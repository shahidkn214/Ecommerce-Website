import { NextRequest, NextResponse } from 'next/server';
import { CartSyncInputSchema } from '@/lib/validators/cartSchemas';
import { validateAndPriceCartItems } from '@/lib/data/cart';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_JSON',
            message: 'A valid JSON request body is required.',
          },
        },
        { status: 400 }
      );
    }

    const parsed = CartSyncInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid cart synchronization payload.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              issue: issue.message,
            })),
          },
        },
        { status: 422 }
      );
    }

    const result = await validateAndPriceCartItems(
      parsed.data.items,
      parsed.data.currency
    );

    return NextResponse.json(
      {
        success: true,
        data: result,
        meta: { timestamp: new Date().toISOString() },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API /api/v1/cart/sync] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Unable to validate cart items at this time.',
        },
      },
      { status: 500 }
    );
  }
}
