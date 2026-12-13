import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/admin';
import { getAdminCustomersList } from '@/lib/data/adminDashboard';

export const dynamic = 'force-dynamic';

const ALLOWED_ACTIVITY = new Set(['all', 'with_orders', 'no_orders']);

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

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') ?? '').trim().slice(0, 100);
  const rawActivity = (searchParams.get('activity') ?? 'all').trim().toLowerCase();
  const activity = ALLOWED_ACTIVITY.has(rawActivity)
    ? (rawActivity as 'all' | 'with_orders' | 'no_orders')
    : 'all';

  const result = await getAdminCustomersList({ search, activity });
  if (result.error) {
    return NextResponse.json(
      { success: false, error: { code: 'QUERY_FAILED', message: result.error } },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        summary: result.summary,
        items: result.items,
      },
    },
    { status: 200 }
  );
}
