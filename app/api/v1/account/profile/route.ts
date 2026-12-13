import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ProfileUpdateSchema } from '@/lib/validators/accountSchemas';

export const dynamic = 'force-dynamic';

interface CustomerRow {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  country_code: string;
  created_at: string;
  updated_at: string;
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

    let { data: profile } = await (supabase
      .from('customers') as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            maybeSingle: () => Promise<{ data: CustomerRow | null }>;
          };
        };
      })
      .select('id, email, first_name, last_name, phone, whatsapp_number, country_code, created_at, updated_at')
      .eq('id', user.id)
      .maybeSingle();

    // Provision customer row if missing (RLS: auth.uid() = id)
    if (!profile && user.email) {
      const { data: created } = await (supabase
        .from('customers') as unknown as {
          upsert: (
            row: Record<string, unknown>,
            opts: { onConflict: string }
          ) => {
            select: (cols: string) => {
              single: () => Promise<{ data: CustomerRow | null }>;
            };
          };
        })
        .upsert(
          {
            id: user.id,
            email: user.email,
            first_name: (user.user_metadata?.first_name as string) || null,
            last_name: (user.user_metadata?.last_name as string) || null,
          },
          { onConflict: 'id' }
        )
        .select('id, email, first_name, last_name, phone, whatsapp_number, country_code, created_at, updated_at')
        .single();
      profile = created;
    }

    return NextResponse.json(
      {
        success: true,
        data: profile
          ? {
              id: profile.id,
              email: user.email || profile.email,
              emailVerified: Boolean(user.email_confirmed_at),
              firstName: profile.first_name || '',
              lastName: profile.last_name || '',
              phone: profile.phone || '',
              whatsappNumber: profile.whatsapp_number || '',
              countryCode: profile.country_code || 'US',
              createdAt: profile.created_at,
            }
          : null,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API GET /api/v1/account/profile] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to load customer profile.' },
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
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
    const parsed = ProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid profile details.',
            details: parsed.error.issues.map((i) => ({
              field: i.path.join('.'),
              issue: i.message,
            })),
          },
        },
        { status: 422 }
      );
    }

    // Never allow updating protected identifiers (id, email) via profile PATCH
    const { data: updated, error: updateErr } = await (supabase
      .from('customers') as unknown as {
        update: (vals: Record<string, unknown>) => {
          eq: (col: string, val: string) => {
            select: (cols: string) => {
              single: () => Promise<{
                data: CustomerRow | null;
                error: { message: string } | null;
              }>;
            };
          };
        };
      })
      .update({
        first_name: parsed.data.firstName,
        last_name: parsed.data.lastName,
        phone: parsed.data.phone || null,
        whatsapp_number: parsed.data.whatsappNumber || null,
        country_code: parsed.data.countryCode,
      })
      .eq('id', user.id)
      .select('id, email, first_name, last_name, phone, whatsapp_number, country_code, created_at, updated_at')
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'UPDATE_FAILED', message: 'Unable to update profile.' },
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          id: updated.id,
          email: user.email || updated.email,
          emailVerified: Boolean(user.email_confirmed_at),
          firstName: updated.first_name || '',
          lastName: updated.last_name || '',
          phone: updated.phone || '',
          whatsappNumber: updated.whatsapp_number || '',
          countryCode: updated.country_code || 'US',
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API PATCH /api/v1/account/profile] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to update profile.' },
      },
      { status: 500 }
    );
  }
}
