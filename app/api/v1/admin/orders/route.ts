import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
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

  try {
    const channel = (request.nextUrl.searchParams.get('channel') || '').trim().toUpperCase();
    const status = (request.nextUrl.searchParams.get('status') || '').trim().toUpperCase();
    const search = (request.nextUrl.searchParams.get('search') || '').trim();

    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    let query = db
      .from('orders')
      .select(
        `
        id, order_number, customer_id, guest_email, guest_phone, order_channel,
        status, payment_status, currency_code, subtotal_amount, shipping_amount,
        discount_amount, total_amount, base_total_usd, shipping_address,
        created_at, updated_at,
        customer:customers(id, email, first_name, last_name, phone, whatsapp_number),
        order_items(id, product_title, variant_sku, color_name, size_value, quantity, unit_price, total_price)
      `
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (channel === 'WEBSITE' || channel === 'WHATSAPP') {
      query = query.eq('order_channel', channel);
    }

    if (status) {
      query = query.eq('status', status);
    }

    if (search) {
      query = query.or(`order_number.ilike.%${search}%,guest_email.ilike.%${search}%`);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json(
        { success: false, error: { code: 'QUERY_FAILED', message: 'Unable to load orders.' } },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data: data ?? [] }, { status: 200 });
  } catch (err) {
    console.error('[API GET /api/v1/admin/orders] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to load orders.' } },
      { status: 500 }
    );
  }
}
