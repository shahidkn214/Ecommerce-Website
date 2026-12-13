import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

export type InventoryStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export function computeInventoryStatus(
  stockQuantity: number,
  lowStockThreshold: number
): InventoryStatus {
  if (stockQuantity <= 0) return 'OUT_OF_STOCK';
  if (stockQuantity <= Math.max(0, lowStockThreshold)) return 'LOW_STOCK';
  return 'IN_STOCK';
}

function isMissingRpcError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42883' ||
    error.code === 'PGRST202' ||
    Boolean(error.message?.includes('Could not find the function'))
  );
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    Boolean(error.message?.includes('Could not find the table'))
  );
}

export interface ReserveStockItemInput {
  variantId: string;
  quantity: number;
}

export async function reserveStockForOrder(params: {
  admin: SupabaseClient<Database>;
  items: ReserveStockItemInput[];
  orderId: string;
  orderNumber: string;
}): Promise<{ ok: true } | { ok: false; conflict: boolean; message: string }> {
  const { admin, items, orderId, orderNumber } = params;
  const rpcClient = admin as unknown as {
    rpc: (
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
  };

  const payload = items.map((i) => ({
    variant_id: i.variantId,
    quantity: i.quantity,
  }));

  const { error } = await rpcClient.rpc('reserve_variant_stock', {
    p_items: payload,
    p_order_id: orderId,
    p_reason: `Reserved for website order ${orderNumber}`,
  });

  if (!error) {
    return { ok: true };
  }

  if (
    error.message?.includes('INSUFFICIENT_STOCK') ||
    error.message?.includes('VARIANT_UNAVAILABLE')
  ) {
    return {
      ok: false,
      conflict: true,
      message: 'One or more items just sold out or lack sufficient stock.',
    };
  }

  // Safe optimistic-lock fallback if migration SQL has not yet been applied
  if (isMissingRpcError(error)) {
    const db = admin as unknown as { from: (table: string) => any };
    const decremented: Array<{ variantId: string; prevQty: number; newQty: number }> = [];

    for (const item of items) {
      const { data: current } = await db
        .from('product_variants')
        .select('id, stock_quantity, is_available')
        .eq('id', item.variantId)
        .maybeSingle();

      if (!current || !current.is_available || Number(current.stock_quantity) < item.quantity) {
        // Rollback earlier decrements in this request
        for (const prev of decremented) {
          await db
            .from('product_variants')
            .update({ stock_quantity: prev.prevQty })
            .eq('id', prev.variantId)
            .eq('stock_quantity', prev.newQty);
        }
        return {
          ok: false,
          conflict: true,
          message: 'One or more items are unavailable or out of stock.',
        };
      }

      const prevQty = Number(current.stock_quantity);
      const newQty = prevQty - item.quantity;
      const { data: updatedRow, error: updErr } = await db
        .from('product_variants')
        .update({ stock_quantity: newQty })
        .eq('id', item.variantId)
        .eq('stock_quantity', prevQty)
        .select('id')
        .maybeSingle();

      if (updErr || !updatedRow) {
        for (const prev of decremented) {
          await db
            .from('product_variants')
            .update({ stock_quantity: prev.prevQty })
            .eq('id', prev.variantId)
            .eq('stock_quantity', prev.newQty);
        }
        return {
          ok: false,
          conflict: true,
          message: 'Stock changed concurrently. Please review your bag and try again.',
        };
      }

      decremented.push({ variantId: item.variantId, prevQty, newQty });
    }

    return { ok: true };
  }

  console.error('[Inventory] reserve_variant_stock error:', error.message);
  return {
    ok: false,
    conflict: false,
    message: 'Unable to reserve inventory for this order.',
  };
}

export async function restoreStockForOrder(params: {
  admin: SupabaseClient<Database>;
  orderId: string;
  orderNumber: string;
  changeSource: 'ORDER_CANCELLED' | 'ORDER_REFUNDED' | 'ORDER_RESTORED';
  adminUserId?: string | null;
}): Promise<void> {
  const { admin, orderId, orderNumber, changeSource, adminUserId } = params;
  const rpcClient = admin as unknown as {
    rpc: (
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
  };

  const reason =
    changeSource === 'ORDER_REFUNDED'
      ? `Stock restored after refund on order ${orderNumber}`
      : `Stock restored after cancellation of order ${orderNumber}`;

  const { error } = await rpcClient.rpc('restore_order_stock', {
    p_order_id: orderId,
    p_change_source: changeSource,
    p_reason: reason,
    p_admin_user_id: adminUserId ?? null,
  });

  if (error && !isMissingRpcError(error)) {
    console.error('[Inventory] restore_order_stock error:', error.message);
  }
}

export async function adjustVariantStock(params: {
  admin: SupabaseClient<Database>;
  variantId: string;
  stockQuantity: number;
  lowStockThreshold?: number;
  reason: string;
  adminUserId: string;
}): Promise<
  | {
      ok: true;
      data: {
        variantId: string;
        productId: string;
        previousQuantity: number;
        newQuantity: number;
        quantityDelta: number;
        lowStockThreshold: number;
        historyRecorded: boolean;
      };
    }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, variantId, stockQuantity, lowStockThreshold, reason, adminUserId } = params;
  const rpcClient = admin as unknown as {
    rpc: (
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{
      data: Record<string, unknown> | null;
      error: { code?: string; message?: string } | null;
    }>;
  };

  const { data: rpcData, error: rpcErr } = await rpcClient.rpc('admin_adjust_variant_stock', {
    p_variant_id: variantId,
    p_new_quantity: stockQuantity,
    p_low_stock_threshold: lowStockThreshold ?? null,
    p_reason: reason,
    p_admin_user_id: adminUserId,
  });

  if (!rpcErr && rpcData) {
    return {
      ok: true,
      data: {
        variantId: String(rpcData.variant_id ?? variantId),
        productId: String(rpcData.product_id ?? ''),
        previousQuantity: Number(rpcData.previous_quantity ?? 0),
        newQuantity: Number(rpcData.new_quantity ?? stockQuantity),
        quantityDelta: Number(rpcData.quantity_delta ?? 0),
        lowStockThreshold: Number(rpcData.low_stock_threshold ?? lowStockThreshold ?? 3),
        historyRecorded: true,
      },
    };
  }

  if (rpcErr?.message?.includes('VARIANT_NOT_FOUND')) {
    return {
      ok: false,
      status: 404,
      code: 'NOT_FOUND',
      message: 'Product variant not found.',
    };
  }

  if (!isMissingRpcError(rpcErr)) {
    return {
      ok: false,
      status: 500,
      code: 'UPDATE_FAILED',
      message: rpcErr?.message || 'Unable to update variant stock.',
    };
  }

  // Fallback if migration hasn't been applied yet
  const db = admin as unknown as { from: (table: string) => any };
  const { data: existing, error: fetchErr } = await db
    .from('product_variants')
    .select('id, product_id, stock_quantity, low_stock_threshold')
    .eq('id', variantId)
    .maybeSingle();

  if (fetchErr || !existing) {
    return {
      ok: false,
      status: 404,
      code: 'NOT_FOUND',
      message: 'Product variant not found.',
    };
  }

  const prevQty = Number(existing.stock_quantity ?? 0);
  const nextThreshold =
    lowStockThreshold !== undefined
      ? lowStockThreshold
      : Number(existing.low_stock_threshold ?? 3);

  const { error: updErr } = await db
    .from('product_variants')
    .update({
      stock_quantity: stockQuantity,
      low_stock_threshold: nextThreshold,
    })
    .eq('id', variantId);

  if (updErr) {
    return {
      ok: false,
      status: 500,
      code: 'UPDATE_FAILED',
      message: updErr.message || 'Unable to update variant stock.',
    };
  }

  let historyRecorded = false;
  if (prevQty !== stockQuantity) {
    const { error: histErr } = await db.from('stock_history').insert({
      variant_id: variantId,
      product_id: existing.product_id,
      previous_quantity: prevQty,
      new_quantity: stockQuantity,
      quantity_delta: stockQuantity - prevQty,
      change_source: 'ADMIN_ADJUSTMENT',
      reason,
      admin_user_id: adminUserId,
    });
    historyRecorded = !histErr && !isMissingTableError(histErr);
  }

  return {
    ok: true,
    data: {
      variantId,
      productId: String(existing.product_id),
      previousQuantity: prevQty,
      newQuantity: stockQuantity,
      quantityDelta: stockQuantity - prevQty,
      lowStockThreshold: nextThreshold,
      historyRecorded,
    },
  };
}
