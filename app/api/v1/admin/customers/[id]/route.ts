import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/admin';
import { getAdminCustomerDetail } from '@/lib/data/adminDashboard';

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
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid customer ID.' } },
      { status: 400 }
    );
  }

  const result = await getAdminCustomerDetail(id);
  if (result.notFound || !result.detail) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: result.notFound ? 'NOT_FOUND' : 'QUERY_FAILED',
          message: result.error || 'Customer not found.',
        },
      },
      { status: result.notFound ? 404 : 500 }
    );
  }

  return NextResponse.json({ success: true, data: result.detail }, { status: 200 });
}
