import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ variantId: string }>;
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

  const { variantId } = await context.params;
  if (!UUID_RE.test(variantId)) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid variant ID.' } },
      { status: 400 }
    );
  }

  try {
    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const { data, error } = await db
      .from('stock_history')
      .select(
        `
        id, variant_id, product_id, previous_quantity, new_quantity,
        quantity_delta, change_source, reason, order_id, admin_user_id, created_at,
        order:orders(id, order_number),
        admin:admin_users(id, email, full_name)
      `
      )
      .eq('variant_id', variantId)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      // Graceful response if stock_history migration has not been applied yet
      if (
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        error.message?.includes('Could not find the table')
      ) {
        return NextResponse.json(
          {
            success: true,
            data: {
              historyAvailable: false,
              entries: [],
            },
          },
          { status: 200 }
        );
      }

      return NextResponse.json(
        { success: false, error: { code: 'QUERY_FAILED', message: 'Unable to load stock history.' } },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          historyAvailable: true,
          entries: data ?? [],
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API GET /api/v1/admin/inventory/[variantId]/history] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to load stock history.' } },
      { status: 500 }
    );
  }
}
