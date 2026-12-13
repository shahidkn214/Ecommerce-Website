import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { AddressInputSchema } from '@/lib/validators/accountSchemas';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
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
    const parsed = AddressInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid address details.' },
        },
        { status: 422 }
      );
    }

    const input = parsed.data;

    if (input.isDefaultShipping) {
      await (supabase
        .from('customer_addresses') as unknown as {
          update: (vals: Record<string, unknown>) => {
            eq: (c: string, v: string) => Promise<unknown>;
          };
        })
        .update({ is_default_shipping: false })
        .eq('customer_id', user.id);
    }
    if (input.isDefaultBilling) {
      await (supabase
        .from('customer_addresses') as unknown as {
          update: (vals: Record<string, unknown>) => {
            eq: (c: string, v: string) => Promise<unknown>;
          };
        })
        .update({ is_default_billing: false })
        .eq('customer_id', user.id);
    }

    const { data: updated, error } = await (supabase
      .from('customer_addresses') as unknown as {
        update: (vals: Record<string, unknown>) => {
          eq: (c: string, v: string) => {
            eq: (c2: string, v2: string) => {
              select: (cols: string) => {
                maybeSingle: () => Promise<{
                  data: Record<string, unknown> | null;
                  error: { message: string } | null;
                }>;
              };
            };
          };
        };
      })
      .update({
        address_line1: input.addressLine1,
        address_line2: input.addressLine2 || null,
        city: input.city,
        state_province: input.stateProvince,
        postal_code: input.postalCode,
        country_code: input.countryCode,
        phone: input.phone || null,
        is_default_shipping: input.isDefaultShipping,
        is_default_billing: input.isDefaultBilling,
      })
      .eq('id', id)
      .eq('customer_id', user.id)
      .select(
        'id, address_line1, address_line2, city, state_province, postal_code, country_code, phone, is_default_shipping, is_default_billing'
      )
      .maybeSingle();

    if (error || !updated) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Address not found.' },
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          id: updated.id,
          addressLine1: updated.address_line1,
          addressLine2: updated.address_line2 || '',
          city: updated.city,
          stateProvince: updated.state_province,
          postalCode: updated.postal_code,
          countryCode: updated.country_code,
          phone: updated.phone || '',
          isDefaultShipping: Boolean(updated.is_default_shipping),
          isDefaultBilling: Boolean(updated.is_default_billing),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API PATCH /api/v1/account/addresses/[id]] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to update address.' },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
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

    await (supabase
      .from('customer_addresses') as unknown as {
        delete: () => {
          eq: (c: string, v: string) => {
            eq: (c2: string, v2: string) => Promise<unknown>;
          };
        };
      })
      .delete()
      .eq('id', id)
      .eq('customer_id', user.id);

    return NextResponse.json({ success: true, data: { deleted: true } }, { status: 200 });
  } catch (err) {
    console.error('[API DELETE /api/v1/account/addresses/[id]] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to delete address.' },
      },
      { status: 500 }
    );
  }
}
