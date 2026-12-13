-- =============================================================================
-- Maison Élan — Phase 7 Segment 2, Part 2: Admin Inventory Management Migration
-- File: supabase/migrations/20261212000000_inventory_management.sql
-- Purpose:
--   1. Creates public.stock_history table to audit all stock changes (admin
--      adjustments and order reservations/restorations).
--   2. Adds concurrency-safe PostgreSQL RPC functions (FOR UPDATE row locks)
--      for checkout stock reservation, order cancellation/refund restoration,
--      and manual admin stock adjustments.
-- Safety:
--   - Additive only. Does NOT modify or delete existing products, variants,
--     categories, or historical orders.
--   - Idempotent (safe to re-run).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Stock History Audit Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  previous_quantity INT NOT NULL CHECK (previous_quantity >= 0),
  new_quantity INT NOT NULL CHECK (new_quantity >= 0),
  quantity_delta INT NOT NULL,
  change_source VARCHAR(30) NOT NULL CHECK (
    change_source IN (
      'ADMIN_ADJUSTMENT',
      'ORDER_CHECKOUT',
      'ORDER_CANCELLED',
      'ORDER_REFUNDED',
      'ORDER_RESTORED'
    )
  ),
  reason TEXT NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  admin_user_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_history_variant_created
  ON public.stock_history(variant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_stock_history_order
  ON public.stock_history(order_id)
  WHERE order_id IS NOT NULL;

-- Row Level Security: active admins can read; writes occur via service_role / SECURITY DEFINER RPCs
ALTER TABLE public.stock_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view stock history" ON public.stock_history;
CREATE POLICY "Admins can view stock history" ON public.stock_history
  FOR SELECT
  USING (
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    AND EXISTS (
      SELECT 1
      FROM public.admin_users au
      WHERE au.id = auth.uid()
        AND au.is_active = TRUE
    )
  );

REVOKE ALL ON TABLE public.stock_history FROM anon, authenticated;
GRANT SELECT ON TABLE public.stock_history TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Atomic Stock Adjustment RPC (Admin Manual Adjustment)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_adjust_variant_stock(
  p_variant_id UUID,
  p_new_quantity INT,
  p_low_stock_threshold INT DEFAULT NULL,
  p_reason TEXT DEFAULT 'Manual admin stock adjustment',
  p_admin_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.product_variants%ROWTYPE;
  v_reason TEXT;
  v_threshold INT;
BEGIN
  IF p_new_quantity IS NULL OR p_new_quantity < 0 THEN
    RAISE EXCEPTION 'INVALID_STOCK_QUANTITY: Stock quantity cannot be negative.';
  END IF;

  IF p_low_stock_threshold IS NOT NULL AND p_low_stock_threshold < 0 THEN
    RAISE EXCEPTION 'INVALID_LOW_STOCK_THRESHOLD: Low stock threshold cannot be negative.';
  END IF;

  SELECT *
  INTO v_row
  FROM public.product_variants
  WHERE id = p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'VARIANT_NOT_FOUND: Product variant not found.';
  END IF;

  v_threshold := COALESCE(p_low_stock_threshold, v_row.low_stock_threshold);
  v_reason := COALESCE(NULLIF(BTRIM(p_reason), ''), 'Manual admin stock adjustment');

  UPDATE public.product_variants
  SET
    stock_quantity = p_new_quantity,
    low_stock_threshold = v_threshold,
    updated_at = NOW()
  WHERE id = p_variant_id;

  IF v_row.stock_quantity <> p_new_quantity THEN
    INSERT INTO public.stock_history (
      variant_id,
      product_id,
      previous_quantity,
      new_quantity,
      quantity_delta,
      change_source,
      reason,
      admin_user_id
    )
    VALUES (
      v_row.id,
      v_row.product_id,
      v_row.stock_quantity,
      p_new_quantity,
      p_new_quantity - v_row.stock_quantity,
      'ADMIN_ADJUSTMENT',
      v_reason,
      p_admin_user_id
    );
  END IF;

  RETURN jsonb_build_object(
    'variant_id', v_row.id,
    'product_id', v_row.product_id,
    'previous_quantity', v_row.stock_quantity,
    'new_quantity', p_new_quantity,
    'quantity_delta', p_new_quantity - v_row.stock_quantity,
    'low_stock_threshold', v_threshold
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. Concurrency-Safe Checkout Stock Reservation RPC
--    Locks rows in deterministic variant_id order to prevent deadlocks &
--    overselling under concurrent checkouts.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_variant_stock(
  p_items JSONB,
  p_order_id UUID DEFAULT NULL,
  p_reason TEXT DEFAULT 'Website checkout order'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_variant public.product_variants%ROWTYPE;
  v_new_qty INT;
  v_reason TEXT;
  v_reserved JSONB := '[]'::jsonb;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'INVALID_ITEMS: At least one item is required for stock reservation.';
  END IF;

  v_reason := COALESCE(NULLIF(BTRIM(p_reason), ''), 'Website checkout order');

  FOR v_item IN
    SELECT
      (elem ->> 'variant_id')::UUID AS variant_id,
      SUM((elem ->> 'quantity')::INT)::INT AS quantity
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY (elem ->> 'variant_id')::UUID
    ORDER BY (elem ->> 'variant_id')::UUID
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0 THEN
      RAISE EXCEPTION 'INVALID_QUANTITY: Quantity must be greater than zero.';
    END IF;

    SELECT *
    INTO v_variant
    FROM public.product_variants
    WHERE id = v_item.variant_id
    FOR UPDATE;

    IF NOT FOUND OR v_variant.is_available IS NOT TRUE THEN
      RAISE EXCEPTION 'VARIANT_UNAVAILABLE:%', v_item.variant_id;
    END IF;

    IF v_variant.stock_quantity < v_item.quantity THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK:%:%', v_item.variant_id, v_variant.stock_quantity;
    END IF;

    v_new_qty := v_variant.stock_quantity - v_item.quantity;

    UPDATE public.product_variants
    SET
      stock_quantity = v_new_qty,
      updated_at = NOW()
    WHERE id = v_variant.id;

    INSERT INTO public.stock_history (
      variant_id,
      product_id,
      previous_quantity,
      new_quantity,
      quantity_delta,
      change_source,
      reason,
      order_id
    )
    VALUES (
      v_variant.id,
      v_variant.product_id,
      v_variant.stock_quantity,
      v_new_qty,
      -v_item.quantity,
      'ORDER_CHECKOUT',
      v_reason,
      p_order_id
    );

    v_reserved := v_reserved || jsonb_build_object(
      'variant_id', v_variant.id,
      'previous_quantity', v_variant.stock_quantity,
      'new_quantity', v_new_qty,
      'quantity', v_item.quantity
    );
  END LOOP;

  RETURN v_reserved;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Idempotent Order Stock Restoration RPC (for Cancelled / Refunded Orders)
--    Restores only the net un-restored quantity previously deducted for p_order_id.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.restore_order_stock(
  p_order_id UUID,
  p_change_source VARCHAR(30) DEFAULT 'ORDER_CANCELLED',
  p_reason TEXT DEFAULT 'Order cancelled - stock restored',
  p_admin_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_variant public.product_variants%ROWTYPE;
  v_new_qty INT;
  v_restore_qty INT;
  v_reason TEXT;
  v_restored JSONB := '[]'::jsonb;
BEGIN
  IF p_order_id IS NULL THEN
    RAISE EXCEPTION 'INVALID_ORDER_ID: Order ID is required.';
  END IF;

  IF p_change_source NOT IN ('ORDER_CANCELLED', 'ORDER_REFUNDED', 'ORDER_RESTORED') THEN
    p_change_source := 'ORDER_RESTORED';
  END IF;

  v_reason := COALESCE(NULLIF(BTRIM(p_reason), ''), 'Order stock restored');

  FOR v_item IN
    SELECT
      sh.variant_id,
      (-SUM(sh.quantity_delta))::INT AS net_deducted
    FROM public.stock_history sh
    WHERE sh.order_id = p_order_id
    GROUP BY sh.variant_id
    HAVING SUM(sh.quantity_delta) < 0
    ORDER BY sh.variant_id
  LOOP
    v_restore_qty := v_item.net_deducted;

    SELECT *
    INTO v_variant
    FROM public.product_variants
    WHERE id = v_item.variant_id
    FOR UPDATE;

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    v_new_qty := v_variant.stock_quantity + v_restore_qty;

    UPDATE public.product_variants
    SET
      stock_quantity = v_new_qty,
      updated_at = NOW()
    WHERE id = v_variant.id;

    INSERT INTO public.stock_history (
      variant_id,
      product_id,
      previous_quantity,
      new_quantity,
      quantity_delta,
      change_source,
      reason,
      order_id,
      admin_user_id
    )
    VALUES (
      v_variant.id,
      v_variant.product_id,
      v_variant.stock_quantity,
      v_new_qty,
      v_restore_qty,
      p_change_source,
      v_reason,
      p_order_id,
      p_admin_user_id
    );

    v_restored := v_restored || jsonb_build_object(
      'variant_id', v_variant.id,
      'previous_quantity', v_variant.stock_quantity,
      'new_quantity', v_new_qty,
      'restored_quantity', v_restore_qty
    );
  END LOOP;

  RETURN v_restored;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_adjust_variant_stock(UUID, INT, INT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_adjust_variant_stock(UUID, INT, INT, TEXT, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.reserve_variant_stock(JSONB, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_variant_stock(JSONB, UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.restore_order_stock(UUID, VARCHAR, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.restore_order_stock(UUID, VARCHAR, TEXT, UUID) TO service_role;
