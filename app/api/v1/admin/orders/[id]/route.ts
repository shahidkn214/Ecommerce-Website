import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminOrderUpdateSchema } from '@/lib/validators/adminSchemas';
import { triggerDeliveryConfirmationEmail } from '@/lib/email/orderNotifications';
import { restoreStockForOrder } from '@/lib/inventory/stockService';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request: NextRequest, context: RouteContext) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'SERVICE_ROLE_MISSING', message: 'SUPABASE_SERVICE_ROLE_KEY is required.' },
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid order ID.' } },
      { status: 400 }
    );
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const { data: order, error } = await db
      .from('orders')
      .select(
        `
        *,
        customer:customers(id, email, first_name, last_name, phone, whatsapp_number),
        order_items(
          id, order_id, product_id, variant_id, product_title, variant_sku,
          color_name, size_value, unit_price, quantity, total_price, created_at,
          variant:product_variants(id, color_hex),
          product:products(id, slug, images:product_images(image_url, is_primary, display_order))
        )
      `
      )
      .eq('id', id)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Order not found.' } },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: order }, { status: 200 });
  } catch (err) {
    console.error('[API GET /api/v1/admin/orders/[id]] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to load order.' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'SERVICE_ROLE_MISSING', message: 'SUPABASE_SERVICE_ROLE_KEY is required.' },
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid order ID.' } },
      { status: 400 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = AdminOrderUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid order update fields.',
            details: parsed.error.issues.map((i) => ({
              field: i.path.join('.'),
              issue: i.message,
            })),
          },
        },
        { status: 422 }
      );
    }

    const input = parsed.data;
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    // Fetch existing order status & stored contact/items before updating (for transition check)
    const { data: existingOrder } = await db
      .from('orders')
      .select(
        `
        id, order_number, status, guest_email, currency_code, total_amount, shipping_address,
        customer:customers(email, first_name, last_name),
        order_items(product_title, variant_sku, color_name, size_value, unit_price, quantity, total_price)
      `
      )
      .eq('id', id)
      .maybeSingle();

    if (!existingOrder) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Order not found.' } },
        { status: 404 }
      );
    }

    const previousStatus = String(existingOrder.status || '');

    const { data: updated, error } = await db
      .from('orders')
      .update({
        status: input.status,
        payment_status: input.paymentStatus,
        carrier_name: input.carrierName || null,
        tracking_number: input.trackingNumber || null,
        tracking_url: input.trackingUrl || null,
        admin_notes: input.adminNotes || null,
      })
      .eq('id', id)
      .select('id, order_number, status, payment_status, carrier_name, tracking_number, tracking_url, admin_notes, updated_at')
      .maybeSingle();

    if (error || !updated) {
      return NextResponse.json(
        { success: false, error: { code: 'UPDATE_FAILED', message: 'Unable to update order.' } },
        { status: 404 }
      );
    }

    // Restore reserved stock when an order transitions into CANCELLED or REFUNDED
    const isCancelOrRefund = updated.status === 'CANCELLED' || updated.status === 'REFUNDED';
    const wasCancelOrRefund = previousStatus === 'CANCELLED' || previousStatus === 'REFUNDED';
    if (isCancelOrRefund && !wasCancelOrRefund) {
      await restoreStockForOrder({
        admin: adminClient,
        orderId: updated.id,
        orderNumber: updated.order_number,
        changeSource: updated.status === 'REFUNDED' ? 'ORDER_REFUNDED' : 'ORDER_CANCELLED',
        adminUserId: guard.admin.userId,
      });
    }

    // Trigger delivery confirmation only on transition into DELIVERED
    if (previousStatus !== 'DELIVERED' && updated.status === 'DELIVERED') {
      try {
        const addr = existingOrder.shipping_address as
          | { firstName?: string; lastName?: string; email?: string }
          | null;
        const cust = existingOrder.customer as
          | { email?: string; first_name?: string; last_name?: string }
          | null;
        const recipientEmail =
          cust?.email || existingOrder.guest_email || addr?.email || null;
        const customerName =
          [addr?.firstName ?? cust?.first_name, addr?.lastName ?? cust?.last_name]
            .filter(Boolean)
            .join(' ') || 'Valued Client';
        const items = (existingOrder.order_items ?? []) as Array<{
          product_title: string;
          variant_sku: string;
          color_name: string;
          size_value: string;
          unit_price: number;
          quantity: number;
          total_price: number;
        }>;

        await triggerDeliveryConfirmationEmail({
          orderId: updated.id,
          previousStatus,
          newStatus: updated.status,
          recipientEmail,
          payload: {
            customerName,
            orderNumber: updated.order_number,
            orderStatus: updated.status,
            currencyCode: existingOrder.currency_code,
            totalAmount: Number(existingOrder.total_amount || 0),
            carrierName: updated.carrier_name,
            trackingNumber: updated.tracking_number,
            items: items.map((i) => ({
              productTitle: i.product_title,
              sku: i.variant_sku,
              colorName: i.color_name,
              sizeValue: i.size_value,
              quantity: Number(i.quantity || 1),
              unitPrice: Number(i.unit_price || 0),
              lineTotal: Number(i.total_price || 0),
            })),
          },
        });
      } catch {
        // Non-blocking notification failure
      }
    }

    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (err) {
    console.error('[API PATCH /api/v1/admin/orders/[id]] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to update order.' } },
      { status: 500 }
    );
  }
}
