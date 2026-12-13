import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { AddressInputSchema } from '@/lib/validators/accountSchemas';

export const dynamic = 'force-dynamic';

interface AddressRow {
  id: string;
  customer_id: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state_province: string;
  postal_code: string;
  country_code: string;
  phone: string | null;
  is_default_shipping: boolean;
  is_default_billing: boolean;
  created_at: string;
}

function formatAddress(row: AddressRow) {
  return {
    id: row.id,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2 || '',
    city: row.city,
    stateProvince: row.state_province,
    postalCode: row.postal_code,
    countryCode: row.country_code,
    phone: row.phone || '',
    isDefaultShipping: Boolean(row.is_default_shipping),
    isDefaultBilling: Boolean(row.is_default_billing),
  };
}

export async function GET() {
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

    const { data, error } = await (supabase
      .from('customer_addresses') as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            order: (col: string, opts: { ascending: boolean }) => Promise<{
              data: AddressRow[] | null;
              error: { message: string } | null;
            }>;
          };
        };
      })
      .select(
        'id, customer_id, address_line1, address_line2, city, state_province, postal_code, country_code, phone, is_default_shipping, is_default_billing, created_at'
      )
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'INTERNAL_ERROR', message: 'Unable to load addresses.' },
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, data: (data || []).map(formatAddress) },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API GET /api/v1/account/addresses] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to load addresses.' },
      },
      { status: 500 }
    );
  }
}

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
    const parsed = AddressInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please check your address fields.',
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

    // Clear previous defaults for this customer if needed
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

    const { data: created, error } = await (supabase
      .from('customer_addresses') as unknown as {
        insert: (row: Record<string, unknown>) => {
          select: (cols: string) => {
            single: () => Promise<{
              data: AddressRow | null;
              error: { message: string } | null;
            }>;
          };
        };
      })
      .insert({
        customer_id: user.id,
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
      .select(
        'id, customer_id, address_line1, address_line2, city, state_province, postal_code, country_code, phone, is_default_shipping, is_default_billing, created_at'
      )
      .single();

    if (error || !created) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'INSERT_FAILED', message: 'Unable to save address.' },
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, data: formatAddress(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error('[API POST /api/v1/account/addresses] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to save address.' },
      },
      { status: 500 }
    );
  }
}
