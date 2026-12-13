import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminStoreSettingsSchema } from '@/lib/validators/adminSchemas';
import { getAdminStoreSettingsData } from '@/lib/data/adminDashboard';

export const dynamic = 'force-dynamic';

export async function GET() {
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

  const { data, error } = await getAdminStoreSettingsData();
  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'QUERY_FAILED', message: error } },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, data }, { status: 200 });
}

export async function PATCH(request: NextRequest) {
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

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'INVALID_JSON', message: 'A valid JSON object is required.' },
        },
        { status: 400 }
      );
    }

    const rawBody = { ...(body as Record<string, unknown>) };
    // Protected brand identity fields cannot be modified via Admin Settings API
    delete rawBody.storeName;
    delete rawBody.storeLogoUrl;
    delete rawBody.logoUrl;
    delete rawBody.storeDescription;

    const existing = await getAdminStoreSettingsData();
    const existingCurrencies = existing.data.currencies
      .filter((c) => c.is_active)
      .map((c) => c.currency_code);

    // Merge partial payloads over existing settings so unrelated fields are preserved
    const mergedPayload = {
      contactEmail: existing.data.settings.contactEmail || null,
      contactPhone: existing.data.settings.contactPhone || null,
      whatsappNumber: existing.data.settings.whatsappNumber || null,
      defaultCurrency: existing.data.settings.defaultCurrency,
      activeCurrencies:
        existingCurrencies.length > 0 ? existingCurrencies : ['USD', 'GBP', 'AED', 'CAD'],
      storeCountry: existing.data.settings.storeCountry,
      timezone: existing.data.settings.timezone,
      locale: existing.data.settings.locale,
      minimumOrderAmountUsd: existing.data.settings.minimumOrderAmountUsd,
      allowGuestCheckout: existing.data.settings.allowGuestCheckout,
      whatsappOrderingEnabled: existing.data.settings.whatsappOrderingEnabled,
      ...rawBody,
    };

    const parsed = AdminStoreSettingsSchema.safeParse(mergedPayload);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message || 'Please check store settings fields.',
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
    // Base USD must remain active; default currency must be in activeCurrencies
    const activeSet = new Set(input.activeCurrencies);
    activeSet.add('USD');
    activeSet.add(input.defaultCurrency);

    const adminClient = createAdminClient();
    const db = adminClient as unknown as { from: (table: string) => any };

    const { error: upsertErr } = await db
      .from('store_settings')
      .upsert(
        {
          id: 1,
          // Preserve existing DB brand identity values untouched
          store_name: existing.data.settings.storeName,
          store_logo_url: existing.data.settings.storeLogoUrl || null,
          store_description: existing.data.settings.storeDescription || null,
          contact_email: input.contactEmail || null,
          contact_phone: input.contactPhone || null,
          whatsapp_number: input.whatsappNumber || null,
          default_currency: input.defaultCurrency,
          store_country: input.storeCountry,
          timezone: input.timezone,
          locale: input.locale,
          minimum_order_amount_usd: input.minimumOrderAmountUsd,
          allow_guest_checkout: input.allowGuestCheckout,
          whatsapp_ordering_enabled: input.whatsappOrderingEnabled,
          updated_by: guard.admin.userId,
        },
        { onConflict: 'id' }
      );

    if (upsertErr) {
      const tableMissing =
        upsertErr.code === '42P01' ||
        upsertErr.code === 'PGRST205' ||
        upsertErr.message?.includes('Could not find the table');

      return NextResponse.json(
        {
          success: false,
          error: {
            code: tableMissing ? 'MIGRATION_REQUIRED' : 'SAVE_FAILED',
            message: tableMissing
              ? 'Store settings table is not initialized yet. Apply supabase/migrations/20261212010000_store_settings.sql first.'
              : 'Unable to save store settings.',
          },
        },
        { status: tableMissing ? 503 : 500 }
      );
    }

    // Update currency_rates is_active flags safely
    const allCodes = ['USD', 'GBP', 'AED', 'CAD'] as const;
    for (const code of allCodes) {
      await db
        .from('currency_rates')
        .update({ is_active: activeSet.has(code) })
        .eq('currency_code', code);
    }

    revalidatePath('/', 'layout');
    revalidatePath('/about', 'page');
    revalidatePath('/contact', 'page');
    revalidatePath('/shipping-returns', 'page');
    revalidatePath('/admin/settings', 'page');
    const refreshed = await getAdminStoreSettingsData();

    return NextResponse.json({ success: true, data: refreshed.data }, { status: 200 });
  } catch (err) {
    console.error('[API PATCH /api/v1/admin/settings] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Unable to save store settings.' } },
      { status: 500 }
    );
  }
}
