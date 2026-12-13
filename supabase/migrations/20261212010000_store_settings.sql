-- =============================================================================
-- Maison Élan — Phase 7 Segment 2, Part 4: Admin Store Settings Migration
-- File: supabase/migrations/20261212010000_store_settings.sql
-- Purpose:
--   1. Creates singleton public.store_settings table for store identity,
--      regional defaults, and order/shopping configuration.
--   2. Configures admin-only RLS SELECT policy and service_role writes.
-- Safety:
--   - Additive only. Does NOT modify existing customers, products, orders,
--     categories, or currency_rates tables.
--   - Idempotent (safe to re-run).
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.store_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name VARCHAR(120) NOT NULL DEFAULT '',
  store_logo_url TEXT,
  store_description TEXT,
  contact_email VARCHAR(255),
  contact_phone VARCHAR(50),
  whatsapp_number VARCHAR(50),
  default_currency VARCHAR(3) NOT NULL DEFAULT 'USD' REFERENCES public.currency_rates(currency_code),
  store_country VARCHAR(2) NOT NULL DEFAULT 'US',
  timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
  locale VARCHAR(20) NOT NULL DEFAULT 'en-US',
  minimum_order_amount_usd NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (minimum_order_amount_usd >= 0),
  allow_guest_checkout BOOLEAN NOT NULL DEFAULT TRUE,
  whatsapp_ordering_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view store settings" ON public.store_settings;
CREATE POLICY "Admins can view store settings" ON public.store_settings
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

REVOKE ALL ON TABLE public.store_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.store_settings TO authenticated;
