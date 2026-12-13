import crypto from 'crypto';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import {
  BASE_USD_CURRENCY,
  convertUsdPrice,
  formatCurrencyAmount,
  type ActiveCurrencyRate,
} from '@/lib/currency/formatCurrency';
import type { SupportedCurrency } from '@/types/currency.types';

export interface ValidatedCartItem {
  variantId: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  sku: string;
  colorName: string;
  colorHex: string;
  sizeValue: string;
  primaryImage: string;
  quantity: number;
  availableStock: number;
  isAvailable: boolean;
  unitPriceUsd: number;
  unitPrice: number;
  lineTotal: number;
  formattedUnitPrice: string;
  formattedLineTotal: string;
}

export interface ValidatedCartResult {
  currency: SupportedCurrency;
  currencyConfig: ActiveCurrencyRate;
  items: ValidatedCartItem[];
  unavailableVariantIds: string[];
  subtotalUsd: number;
  subtotal: number;
  formattedSubtotal: string;
  totalQuantity: number;
}

const GUEST_COOKIE_NAME = 'maison_guest_session';

function getSessionSecret(): string {
  return (
    process.env.ADMIN_JWT_SECRET ||
    process.env.CRON_SECRET_KEY ||
    'local-dev-guest-session-secret'
  );
}

export function signGuestSessionId(rawId: string): string {
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(rawId)
    .digest('hex')
    .slice(0, 24);
  return `${rawId}.${sig}`;
}

export function verifyGuestSessionToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [rawId, sig] = token.split('.');
  if (!rawId || !sig) return null;
  const expected = signGuestSessionId(rawId).split('.')[1];
  if (!expected || sig.length !== expected.length) return null;
  const match = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  return match ? rawId : null;
}

export async function getOrCreateGuestSession(): Promise<{
  guestSessionId: string;
  signedToken: string;
  isNew: boolean;
}> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  const verified = verifyGuestSessionToken(existing);
  if (verified && existing) {
    return { guestSessionId: verified, signedToken: existing, isNew: false };
  }
  const rawId = crypto.randomUUID();
  const signedToken = signGuestSessionId(rawId);
  return { guestSessionId: rawId, signedToken, isNew: true };
}

export const GUEST_SESSION_COOKIE_NAME = GUEST_COOKIE_NAME;

/**
 * Resolve active currency rate from Supabase (respects is_active).
 */
export async function resolveActiveCurrency(
  requested: SupportedCurrency
): Promise<ActiveCurrencyRate> {
  if (requested === 'USD') return BASE_USD_CURRENCY;

  const supabase = await createClient();
  const { data } = await supabase
    .from('currency_rates')
    .select(
      'currency_code, currency_name, symbol, exchange_rate_to_usd, safety_buffer_pct, decimal_places, is_active'
    )
    .eq('currency_code', requested)
    .eq('is_active', true)
    .maybeSingle();

  if (!data) return BASE_USD_CURRENCY;

  const row = data as unknown as {
    currency_code: SupportedCurrency;
    currency_name: string;
    symbol: string;
    exchange_rate_to_usd: number;
    safety_buffer_pct: number;
    decimal_places: number;
    is_active: boolean;
  };

  return {
    currencyCode: row.currency_code,
    currencyName: row.currency_name,
    symbol: row.symbol,
    exchangeRateToUsd: Number(row.exchange_rate_to_usd),
    safetyBufferPct: Number(row.safety_buffer_pct),
    decimalPlaces: Number(row.decimal_places),
    isActive: Boolean(row.is_active),
  };
}

interface VariantQueryRow {
  id: string;
  product_id: string;
  sku: string;
  color_name: string;
  color_hex: string;
  size_value: string;
  stock_quantity: number;
  price_override_usd: number | null;
  is_available: boolean;
  product: {
    id: string;
    title: string;
    slug: string;
    base_price_usd: number;
    status: string;
    category: { is_active: boolean } | null;
    images: Array<{
      image_url: string;
      is_primary: boolean;
      display_order: number | null;
    }> | null;
  } | null;
}

/**
 * Server-side cart validation & price computation.
 * Never trusts client-submitted prices or stock.
 */
export async function validateAndPriceCartItems(
  rawItems: Array<{ variantId: string; quantity: number }>,
  requestedCurrency: SupportedCurrency = 'USD'
): Promise<ValidatedCartResult> {
  const currencyConfig = await resolveActiveCurrency(requestedCurrency);

  if (rawItems.length === 0) {
    return {
      currency: currencyConfig.currencyCode,
      currencyConfig,
      items: [],
      unavailableVariantIds: [],
      subtotalUsd: 0,
      subtotal: 0,
      formattedSubtotal: formatCurrencyAmount(0, currencyConfig),
      totalQuantity: 0,
    };
  }

  // Deduplicate quantities by variantId
  const qtyByVariant = new Map<string, number>();
  for (const item of rawItems) {
    const prev = qtyByVariant.get(item.variantId) || 0;
    qtyByVariant.set(item.variantId, Math.min(20, prev + item.quantity));
  }
  const variantIds = Array.from(qtyByVariant.keys());

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('product_variants')
    .select(
      `
      id,
      product_id,
      sku,
      color_name,
      color_hex,
      size_value,
      stock_quantity,
      price_override_usd,
      is_available,
      product:products!inner(
        id,
        title,
        slug,
        base_price_usd,
        status,
        category:categories!inner(is_active),
        images:product_images(image_url, is_primary, display_order)
      )
    `
    )
    .in('id', variantIds);

  if (error) {
    console.warn('[Cart Validation Notice]:', error.message);
    return {
      currency: currencyConfig.currencyCode,
      currencyConfig,
      items: [],
      unavailableVariantIds: variantIds,
      subtotalUsd: 0,
      subtotal: 0,
      formattedSubtotal: formatCurrencyAmount(0, currencyConfig),
      totalQuantity: 0,
    };
  }

  const rows = (data || []) as unknown as VariantQueryRow[];
  const rowMap = new Map<string, VariantQueryRow>();
  rows.forEach((r) => rowMap.set(r.id, r));

  const validItems: ValidatedCartItem[] = [];
  const unavailableVariantIds: string[] = [];
  let subtotalUsd = 0;
  let subtotal = 0;
  let totalQuantity = 0;

  for (const [variantId, requestedQty] of qtyByVariant.entries()) {
    const v = rowMap.get(variantId);
    const prod = v?.product;
    const isPurchasable =
      Boolean(v) &&
      Boolean(prod) &&
      prod?.status === 'ACTIVE' &&
      Boolean(prod?.category?.is_active) &&
      Boolean(v?.is_available) &&
      (v?.stock_quantity ?? 0) > 0;

    if (!v || !prod || !isPurchasable) {
      unavailableVariantIds.push(variantId);
      continue;
    }

    const cappedQty = Math.min(requestedQty, v.stock_quantity);
    const unitPriceUsd =
      v.price_override_usd !== null
        ? Number(v.price_override_usd)
        : Number(prod.base_price_usd);

    const { amount: unitPrice } = convertUsdPrice(unitPriceUsd, currencyConfig);
    const lineTotal =
      Math.round((unitPrice * cappedQty + Number.EPSILON) * Math.pow(10, currencyConfig.decimalPlaces)) /
      Math.pow(10, currencyConfig.decimalPlaces);

    const sortedImgs = [...(prod.images || [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );
    const primaryImage =
      sortedImgs.find((img) => img.is_primary)?.image_url ||
      sortedImgs[0]?.image_url ||
      '';

    subtotalUsd += unitPriceUsd * cappedQty;
    subtotal += lineTotal;
    totalQuantity += cappedQty;

    validItems.push({
      variantId: v.id,
      productId: prod.id,
      productTitle: prod.title,
      productSlug: prod.slug,
      sku: v.sku,
      colorName: v.color_name,
      colorHex: v.color_hex,
      sizeValue: v.size_value,
      primaryImage,
      quantity: cappedQty,
      availableStock: v.stock_quantity,
      isAvailable: true,
      unitPriceUsd,
      unitPrice,
      lineTotal,
      formattedUnitPrice: formatCurrencyAmount(unitPrice, currencyConfig),
      formattedLineTotal: formatCurrencyAmount(lineTotal, currencyConfig),
    });
  }

  const roundedSubtotal =
    Math.round((subtotal + Number.EPSILON) * Math.pow(10, currencyConfig.decimalPlaces)) /
    Math.pow(10, currencyConfig.decimalPlaces);

  return {
    currency: currencyConfig.currencyCode,
    currencyConfig,
    items: validItems,
    unavailableVariantIds,
    subtotalUsd: Math.round((subtotalUsd + Number.EPSILON) * 100) / 100,
    subtotal: roundedSubtotal,
    formattedSubtotal: formatCurrencyAmount(roundedSubtotal, currencyConfig),
    totalQuantity,
  };
}
