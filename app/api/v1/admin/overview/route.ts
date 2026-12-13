import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return guard.response;
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVICE_ROLE_MISSING',
          message: 'SUPABASE_SERVICE_ROLE_KEY is required on the server for admin operations.',
        },
      },
      { status: 503 }
    );
  }

  try {
    const adminClient = createAdminClient();

    const [productsRes, activeProductsRes, categoriesRes, variantsRes, ordersRes, intentsRes] =
      await Promise.all([
        adminClient.from('products').select('id', { count: 'exact', head: true }),
        adminClient
          .from('products')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'ACTIVE'),
        adminClient
          .from('categories')
          .select('id', { count: 'exact', head: true })
          .eq('is_active', true),
        adminClient
          .from('product_variants')
          .select('stock_quantity, low_stock_threshold'),
        adminClient.from('orders').select('status'),
        adminClient
          .from('whatsapp_order_intents')
          .select('id', { count: 'exact', head: true }),
      ]);

    const variantRows = (variantsRes.data ?? []) as Array<{
      stock_quantity: number;
      low_stock_threshold: number;
    }>;

    const orderRows = (ordersRes.data ?? []) as Array<{ status: string }>;
    const pendingOrders = orderRows.filter((o) => o.status === 'PENDING_PAYMENT').length;
    const processingOrders = orderRows.filter(
      (o) => o.status === 'CONFIRMED' || o.status === 'IN_PRODUCTION'
    ).length;
    const shippedOrders = orderRows.filter((o) => o.status === 'SHIPPED').length;
    const deliveredOrders = orderRows.filter((o) => o.status === 'DELIVERED').length;

    const lowStockCount = variantRows.filter(
      (v) => v.stock_quantity <= v.low_stock_threshold
    ).length;

    return NextResponse.json(
      {
        success: true,
        data: {
          totalProducts: productsRes.count ?? 0,
          activeProducts: activeProductsRes.count ?? 0,
          activeCategories: categoriesRes.count ?? 0,
          totalVariants: variantRows.length,
          lowStockVariants: lowStockCount,
          totalOrders: orderRows.length,
          pendingOrders,
          processingOrders,
          shippedOrders,
          deliveredOrders,
          whatsappIntents: intentsRes.count ?? 0,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API GET /api/v1/admin/overview] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to load admin overview.' },
      },
      { status: 500 }
    );
  }
}
