import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  CartItemInputSchema,
  CartPatchInputSchema,
} from '@/lib/validators/cartSchemas';
import {
  getOrCreateGuestSession,
  GUEST_SESSION_COOKIE_NAME,
  validateAndPriceCartItems,
} from '@/lib/data/cart';
import type { SupportedCurrency } from '@/types/currency.types';

export const dynamic = 'force-dynamic';

interface CartRow {
  id: string;
  currency_code: string;
}

interface CartItemRow {
  variant_id: string;
  quantity: number;
}

async function getSupabaseCartOwner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    return { mode: 'authenticated' as const, userId: user.id, supabase };
  }

  const guest = await getOrCreateGuestSession();
  return {
    mode: 'guest' as const,
    guestSessionId: guest.guestSessionId,
    signedToken: guest.signedToken,
    isNewGuestCookie: guest.isNew,
    supabase,
  };
}

function attachGuestCookieIfNeeded(
  response: NextResponse,
  owner: Awaited<ReturnType<typeof getSupabaseCartOwner>>
) {
  if (owner.mode === 'guest' && owner.isNewGuestCookie) {
    response.cookies.set(GUEST_SESSION_COOKIE_NAME, owner.signedToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

function parseRequestedCurrency(request: NextRequest): SupportedCurrency {
  const raw = request.nextUrl.searchParams.get('currency');
  if (raw === 'GBP' || raw === 'AED' || raw === 'CAD' || raw === 'USD') {
    return raw;
  }
  return 'USD';
}

export async function GET(request: NextRequest) {
  try {
    const owner = await getSupabaseCartOwner();
    const currency = parseRequestedCurrency(request);

    if (owner.mode === 'authenticated') {
      const { data: cartRow } = await (owner.supabase
        .from('carts') as unknown as {
          select: (cols: string) => {
            eq: (col: string, val: string) => {
              maybeSingle: () => Promise<{ data: CartRow | null }>;
            };
          };
        })
        .select('id, currency_code')
        .eq('customer_id', owner.userId)
        .maybeSingle();

      if (!cartRow) {
        const empty = await validateAndPriceCartItems([], currency);
        return NextResponse.json(
          { success: true, data: { ...empty, ownership: 'authenticated' } },
          { status: 200 }
        );
      }

      const { data: itemRows } = await (owner.supabase
        .from('cart_items') as unknown as {
          select: (cols: string) => {
            eq: (col: string, val: string) => Promise<{ data: CartItemRow[] | null }>;
          };
        })
        .select('variant_id, quantity')
        .eq('cart_id', cartRow.id);

      const items = (itemRows || []).map((r) => ({
        variantId: r.variant_id,
        quantity: r.quantity,
      }));
      const validated = await validateAndPriceCartItems(items, currency);
      return NextResponse.json(
        { success: true, data: { ...validated, ownership: 'authenticated' } },
        { status: 200 }
      );
    }

    // Guest mode: if service_role is provisioned, read from carts table by guest_session_id
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { createAdminClient } = await import('@/lib/supabase/admin');
      const admin = createAdminClient();
      const { data: cartRow } = await (admin
        .from('carts') as unknown as {
          select: (cols: string) => {
            eq: (col: string, val: string) => {
              maybeSingle: () => Promise<{ data: CartRow | null }>;
            };
          };
        })
        .select('id, currency_code')
        .eq('guest_session_id', owner.guestSessionId)
        .maybeSingle();

      if (cartRow) {
        const { data: itemRows } = await (admin
          .from('cart_items') as unknown as {
            select: (cols: string) => {
              eq: (col: string, val: string) => Promise<{ data: CartItemRow[] | null }>;
            };
          })
          .select('variant_id, quantity')
          .eq('cart_id', cartRow.id);

        const items = (itemRows || []).map((r) => ({
          variantId: r.variant_id,
          quantity: r.quantity,
        }));
        const validated = await validateAndPriceCartItems(items, currency);
        return attachGuestCookieIfNeeded(
          NextResponse.json(
            { success: true, data: { ...validated, ownership: 'guest_persisted' } },
            { status: 200 }
          ),
          owner
        );
      }
    }

    const empty = await validateAndPriceCartItems([], currency);
    return attachGuestCookieIfNeeded(
      NextResponse.json(
        { success: true, data: { ...empty, ownership: 'guest_session' } },
        { status: 200 }
      ),
      owner
    );
  } catch (err) {
    console.error('[API GET /api/v1/cart] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to load shopping bag.' },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = CartItemInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid cart item payload.',
            details: parsed.error.issues.map((i) => ({
              field: i.path.join('.'),
              issue: i.message,
            })),
          },
        },
        { status: 422 }
      );
    }

    const currency = parseRequestedCurrency(request);
    const owner = await getSupabaseCartOwner();

    // Verify variant availability & stock on the server first
    const check = await validateAndPriceCartItems([parsed.data], currency);
    if (check.items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VARIANT_UNAVAILABLE',
            message: 'This item or selected variant is currently unavailable or out of stock.',
          },
        },
        { status: 409 }
      );
    }

    const serverItem = check.items[0];
    if (parsed.data.quantity > serverItem.availableStock) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INSUFFICIENT_STOCK',
            message: `Only ${serverItem.availableStock} unit(s) available in stock.`,
          },
        },
        { status: 409 }
      );
    }

    if (owner.mode === 'authenticated') {
      // Ensure cart exists for customer
      let { data: cartRow } = await (owner.supabase
        .from('carts') as unknown as {
          select: (cols: string) => {
            eq: (col: string, val: string) => {
              maybeSingle: () => Promise<{ data: CartRow | null }>;
            };
          };
        })
        .select('id, currency_code')
        .eq('customer_id', owner.userId)
        .maybeSingle();

      if (!cartRow) {
        const { data: created } = await (owner.supabase
          .from('carts') as unknown as {
            insert: (row: Record<string, unknown>) => {
              select: (cols: string) => {
                single: () => Promise<{ data: CartRow | null }>;
              };
            };
          })
          .insert({ customer_id: owner.userId, currency_code: currency })
          .select('id, currency_code')
          .single();
        cartRow = created;
      }

      if (cartRow) {
        const { data: existingItem } = await (owner.supabase
          .from('cart_items') as unknown as {
            select: (cols: string) => {
              eq: (col: string, val: string) => {
                eq: (col2: string, val2: string) => {
                  maybeSingle: () => Promise<{ data: CartItemRow | null }>;
                };
              };
            };
          })
          .select('variant_id, quantity')
          .eq('cart_id', cartRow.id)
          .eq('variant_id', parsed.data.variantId)
          .maybeSingle();

        const nextQty = Math.min(
          serverItem.availableStock,
          (existingItem?.quantity || 0) + parsed.data.quantity
        );

        await (owner.supabase
          .from('cart_items') as unknown as {
            upsert: (
              row: Record<string, unknown>,
              opts: { onConflict: string }
            ) => Promise<unknown>;
          })
          .upsert(
            {
              cart_id: cartRow.id,
              variant_id: parsed.data.variantId,
              quantity: nextQty,
            },
            { onConflict: 'cart_id,variant_id' }
          );
      }
    }

    const res = NextResponse.json(
      {
        success: true,
        data: {
          item: serverItem,
          ownership: owner.mode,
        },
      },
      { status: 201 }
    );
    return attachGuestCookieIfNeeded(res, owner);
  } catch (err) {
    console.error('[API POST /api/v1/cart] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to add item to shopping bag.' },
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = CartPatchInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid quantity update payload.',
          },
        },
        { status: 422 }
      );
    }

    const currency = parseRequestedCurrency(request);
    const owner = await getSupabaseCartOwner();

    if (parsed.data.quantity === 0) {
      if (owner.mode === 'authenticated') {
        const { data: cartRow } = await (owner.supabase
          .from('carts') as unknown as {
            select: (cols: string) => {
              eq: (col: string, val: string) => {
                maybeSingle: () => Promise<{ data: CartRow | null }>;
              };
            };
          })
          .select('id, currency_code')
          .eq('customer_id', owner.userId)
          .maybeSingle();

        if (cartRow) {
          await (owner.supabase
            .from('cart_items') as unknown as {
              delete: () => {
                eq: (c: string, v: string) => {
                  eq: (c2: string, v2: string) => Promise<unknown>;
                };
              };
            })
            .delete()
            .eq('cart_id', cartRow.id)
            .eq('variant_id', parsed.data.variantId);
        }
      }
      return attachGuestCookieIfNeeded(
        NextResponse.json({ success: true, data: { removed: true } }, { status: 200 }),
        owner
      );
    }

    const check = await validateAndPriceCartItems(
      [{ variantId: parsed.data.variantId, quantity: parsed.data.quantity }],
      currency
    );

    if (check.items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VARIANT_UNAVAILABLE',
            message: 'Selected variant is unavailable or out of stock.',
          },
        },
        { status: 409 }
      );
    }

    const serverItem = check.items[0];
    if (owner.mode === 'authenticated') {
      const { data: cartRow } = await (owner.supabase
        .from('carts') as unknown as {
          select: (cols: string) => {
            eq: (col: string, val: string) => {
              maybeSingle: () => Promise<{ data: CartRow | null }>;
            };
          };
        })
        .select('id, currency_code')
        .eq('customer_id', owner.userId)
        .maybeSingle();

      if (cartRow) {
        await (owner.supabase
          .from('cart_items') as unknown as {
            upsert: (
              row: Record<string, unknown>,
              opts: { onConflict: string }
            ) => Promise<unknown>;
          })
          .upsert(
            {
              cart_id: cartRow.id,
              variant_id: parsed.data.variantId,
              quantity: serverItem.quantity,
            },
            { onConflict: 'cart_id,variant_id' }
          );
      }
    }

    return attachGuestCookieIfNeeded(
      NextResponse.json({ success: true, data: { item: serverItem } }, { status: 200 }),
      owner
    );
  } catch (err) {
    console.error('[API PATCH /api/v1/cart] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to update cart quantity.' },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const variantId = request.nextUrl.searchParams.get('variantId');
    const owner = await getSupabaseCartOwner();

    if (owner.mode === 'authenticated') {
      const { data: cartRow } = await (owner.supabase
        .from('carts') as unknown as {
          select: (cols: string) => {
            eq: (col: string, val: string) => {
              maybeSingle: () => Promise<{ data: CartRow | null }>;
            };
          };
        })
        .select('id, currency_code')
        .eq('customer_id', owner.userId)
        .maybeSingle();

      if (cartRow) {
        if (variantId) {
          await (owner.supabase
            .from('cart_items') as unknown as {
              delete: () => {
                eq: (c: string, v: string) => {
                  eq: (c2: string, v2: string) => Promise<unknown>;
                };
              };
            })
            .delete()
            .eq('cart_id', cartRow.id)
            .eq('variant_id', variantId);
        } else {
          await (owner.supabase
            .from('cart_items') as unknown as {
              delete: () => { eq: (c: string, v: string) => Promise<unknown> };
            })
            .delete()
            .eq('cart_id', cartRow.id);
        }
      }
    }

    return attachGuestCookieIfNeeded(
      NextResponse.json({ success: true, data: { cleared: !variantId } }, { status: 200 }),
      owner
    );
  } catch (err) {
    console.error('[API DELETE /api/v1/cart] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to remove item from bag.' },
      },
      { status: 500 }
    );
  }
}
