import 'server-only';
import { BRAND_CONFIG, DEFAULT_COUNTRY, DEFAULT_CURRENCY } from '@/lib/constants';
import type { SupportedCountry, SupportedCurrency } from '@/types/currency.types';

export interface PublicStoreSettings {
  storeName: string;
  storeLogoUrl: string;
  storeDescription: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  defaultCurrency: SupportedCurrency;
  storeCountry: SupportedCountry;
  minimumOrderAmountUsd: number;
  allowGuestCheckout: boolean;
  whatsappOrderingEnabled: boolean;
}

export function getDiscoveredDefaultStoreSettings(): PublicStoreSettings {
  return {
    storeName: BRAND_CONFIG.name,
    storeLogoUrl: '/images/brand-icon.png',
    storeDescription: BRAND_CONFIG.description,
    contactEmail: '', // Intentionally blank until configured by the client
    contactPhone: BRAND_CONFIG.defaultWhatsAppNumber,
    whatsappNumber: BRAND_CONFIG.defaultWhatsAppNumber,
    defaultCurrency: DEFAULT_CURRENCY,
    storeCountry: DEFAULT_COUNTRY,
    minimumOrderAmountUsd: 0,
    allowGuestCheckout: true,
    whatsappOrderingEnabled: true,
  };
}

/**
 * Resolves public storefront settings from `public.store_settings` (id = 1),
 * falling back cleanly to real discovered project defaults when not yet saved.
 */
export async function getPublicStoreSettings(): Promise<PublicStoreSettings> {
  const defaults = getDiscoveredDefaultStoreSettings();

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return defaults;
  }

  try {
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const admin = createAdminClient();
    const db = admin as unknown as { from: (table: string) => any };

    const { data: row, error } = (await db
      .from('store_settings')
      .select(
        'store_name, store_logo_url, store_description, contact_email, contact_phone, whatsapp_number, default_currency, store_country, minimum_order_amount_usd, allow_guest_checkout, whatsapp_ordering_enabled'
      )
      .eq('id', 1)
      .maybeSingle()) as {
      data: Record<string, unknown> | null;
      error: { code?: string; message?: string } | null;
    };

    if (error || !row) {
      return defaults;
    }

    const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

    return {
      // Core brand identity comes from trusted code/configuration (not admin-editable)
      storeName: defaults.storeName,
      storeLogoUrl: defaults.storeLogoUrl,
      storeDescription: defaults.storeDescription,
      contactEmail: str(row.contact_email), // Keep blank if not configured
      contactPhone: str(row.contact_phone) || defaults.contactPhone,
      whatsappNumber: str(row.whatsapp_number) || defaults.whatsappNumber,
      defaultCurrency:
        (row.default_currency as SupportedCurrency) || defaults.defaultCurrency,
      storeCountry: (row.store_country as SupportedCountry) || defaults.storeCountry,
      minimumOrderAmountUsd:
        row.minimum_order_amount_usd !== null && row.minimum_order_amount_usd !== undefined
          ? Math.max(0, Number(row.minimum_order_amount_usd))
          : defaults.minimumOrderAmountUsd,
      allowGuestCheckout:
        typeof row.allow_guest_checkout === 'boolean'
          ? row.allow_guest_checkout
          : defaults.allowGuestCheckout,
      whatsappOrderingEnabled:
        typeof row.whatsapp_ordering_enabled === 'boolean'
          ? row.whatsapp_ordering_enabled
          : defaults.whatsappOrderingEnabled,
    };
  } catch {
    return defaults;
  }
}
