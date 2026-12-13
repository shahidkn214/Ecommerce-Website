import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CartMergeSchema } from '@/lib/validators/accountSchemas';
import { validateAndPriceCartItems } from '@/lib/data/cart';

export const dynamic = 'force-dynamic';

interface CartRow {
  id: string;
}

interface CartItemRow {
  variant_id: string;
  quantity: number;
}

/**
 * Safely merges guest cart items into the authenticated customer's Supabase cart.
 * Revalidates availability, stock limits, and prices strictly on the server.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
        },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = CartMergeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid cart merge payload.' },
        },
        { status: 422 }
      );
    }

    if (parsed.data.items.length === 0) {
      return NextResponse.json(
        { success: true, data: { mergedCount: 0 } },
        { status: 200 }
      );
    }

    // Revalidate guest items server-side
    const validated = await validateAndPriceCartItems(parsed.data.items, 'USD');
    if (validated.items.length === 0) {
      return NextResponse.json(
        { success: true, data: { mergedCount: 0 } },
        { status: 200 }
      );
    }

    // Ensure authenticated customer has a cart
    let { data: cartRow } = await (supabase
      .from('carts') as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            maybeSingle: () => Promise<{ data: CartRow | null }>;
          };
        };
      })
      .select('id')
      .eq('customer_id', user.id)
      .maybeSingle();

    if (!cartRow) {
      const { data: created } = await (supabase
        .from('carts') as unknown as {
          insert: (row: Record<string, unknown>) => {
            select: (cols: string) => {
              single: () => Promise<{ data: CartRow | null }>;
            };
          };
        })
        .insert({ customer_id: user.id, currency_code: 'USD' })
        .select('id')
        .single();
      cartRow = created;
    }

    if (!cartRow) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'CART_ERROR', message: 'Unable to initialize customer cart.' },
        },
        { status: 500 }
      );
    }

    const { data: existingRows } = await (supabase
      .from('cart_items') as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: string) => Promise<{ data: CartItemRow[] | null }>;
        };
      })
      .select('variant_id, quantity')
      .eq('cart_id', cartRow.id);

    const existingQtyMap = new Map<string, number>();
    (existingRows || []).forEach((r) => existingQtyMap.set(r.variant_id, r.quantity));

    let mergedCount = 0;
    for (const item of validated.items) {
      const currentQty = existingQtyMap.get(item.variantId) || 0;
      const mergedQty = Math.min(item.availableStock, currentQty + item.quantity);
      if (mergedQty <= 0) continue;

      await (supabase
        .from('cart_items') as unknown as {
          upsert: (
            row: Record<string, unknown>,
            opts: { onConflict: string }
          ) => Promise<unknown>;
        })
        .upsert(
          {
            cart_id: cartRow.id,
            variant_id: item.variantId,
            quantity: mergedQty,
          },
          { onConflict: 'cart_id,variant_id' }
        );
      existingQtyMap.set(item.variantId, mergedQty);
      mergedCount += 1;
    }

    return NextResponse.json(
      { success: true, data: { mergedCount } },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API POST /api/v1/cart/merge] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to merge guest cart.' },
      },
      { status: 500 }
    );
  }
}
