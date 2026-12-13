import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminStockUpdateSchema } from '@/lib/validators/adminSchemas';
import { adjustVariantStock, computeInventoryStatus } from '@/lib/inventory/stockService';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ variantId: string }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

  const { variantId } = await context.params;
  if (!UUID_RE.test(variantId)) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_ID', message: 'Invalid variant ID.' } },
      { status: 400 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = AdminStockUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message || 'Invalid stock update fields.',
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

    const result = await adjustVariantStock({
      admin: adminClient,
      variantId,
      stockQuantity: input.stockQuantity,
      lowStockThreshold: input.lowStockThreshold,
      reason: input.reason,
      adminUserId: guard.admin.userId,
    });

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: { code: result.code, message: result.message } },
        { status: result.status }
      );
    }

    const stockStatus = computeInventoryStatus(
      result.data.newQuantity,
      result.data.lowStockThreshold
    );

    revalidatePath('/', 'layout');
    revalidatePath('/admin/inventory', 'page');

    return NextResponse.json(
      {
        success: true,
        data: {
          ...result.data,
          stockStatus,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API PATCH /api/v1/admin/inventory/[variantId]] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to update stock.' } },
      { status: 500 }
    );
  }
}
