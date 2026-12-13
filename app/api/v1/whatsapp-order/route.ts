import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { WhatsAppOrderIntentSchema } from '@/lib/validators/whatsappSchemas';
import {
  BASE_USD_CURRENCY,
  convertUsdPrice,
  formatCurrencyAmount,
  type ActiveCurrencyRate,
} from '@/lib/currency/formatCurrency';
import {
  buildWhatsAppDeepLink,
  buildWhatsAppOrderMessage,
} from '@/lib/whatsapp/messageGenerator';
import { getPublicStoreSettings } from '@/lib/data/storeSettings';
import type { SupportedCurrency } from '@/types/currency.types';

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

    const parsed = WhatsAppOrderIntentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid WhatsApp order inquiry parameters.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              issue: issue.message,
            })),
          },
        },
        { status: 422 }
      );
    }

    const storeSettings = await getPublicStoreSettings();
    if (!storeSettings.whatsappOrderingEnabled) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'WHATSAPP_ORDERING_DISABLED',
            message:
              'WhatsApp concierge ordering is currently disabled. Please complete your order via website checkout.',
          },
        },
        { status: 403 }
      );
    }

    const input = parsed.data;
    const supabase = await createClient();

    // 1. Resolve authoritative active currency rate from Supabase (never trust client prices)
    let activeCurrency: ActiveCurrencyRate = BASE_USD_CURRENCY;
    if (input.currency !== 'USD') {
      const { data: currencyRow } = await supabase
        .from('currency_rates')
        .select(
          'currency_code, currency_name, symbol, exchange_rate_to_usd, safety_buffer_pct, decimal_places, is_active'
        )
        .eq('currency_code', input.currency)
        .eq('is_active', true)
        .maybeSingle();

      if (currencyRow) {
        const row = currencyRow as unknown as {
          currency_code: SupportedCurrency;
          currency_name: string;
          symbol: string;
          exchange_rate_to_usd: number;
          safety_buffer_pct: number;
          decimal_places: number;
          is_active: boolean;
        };
        activeCurrency = {
          currencyCode: row.currency_code,
          currencyName: row.currency_name,
          symbol: row.symbol,
          exchangeRateToUsd: Number(row.exchange_rate_to_usd),
          safetyBufferPct: Number(row.safety_buffer_pct),
          decimalPlaces: Number(row.decimal_places),
          isActive: Boolean(row.is_active),
        };
      }
    }

    // 2. Resolve authoritative product & variant price server-side when productId is provided
    let resolvedTitle = input.productTitle;
    let resolvedSku = input.sku;
    let resolvedColor = input.colorName;
    let resolvedSize = input.sizeValue;
    let basePriceUsd = 0;

    if (input.productId) {
      const { data: productRow } = await supabase
        .from('products')
        .select('id, title, base_price_usd, status, category:categories!inner(is_active)')
        .eq('id', input.productId)
        .eq('status', 'ACTIVE')
        .eq('category.is_active', true)
        .maybeSingle();

      if (!productRow) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'PRODUCT_NOT_FOUND',
              message: 'The selected product is not available.',
            },
          },
          { status: 404 }
        );
      }

      const prod = productRow as unknown as {
        id: string;
        title: string;
        base_price_usd: number;
      };
      resolvedTitle = prod.title;
      basePriceUsd = Number(prod.base_price_usd);

      if (input.variantId) {
        const { data: variantRow } = await supabase
          .from('product_variants')
          .select('id, sku, color_name, size_value, price_override_usd, is_available, stock_quantity')
          .eq('id', input.variantId)
          .eq('product_id', prod.id)
          .eq('is_available', true)
          .maybeSingle();

        if (variantRow) {
          const v = variantRow as unknown as {
            sku: string;
            color_name: string;
            size_value: string;
            price_override_usd: number | null;
          };
          resolvedSku = v.sku;
          resolvedColor = v.color_name;
          resolvedSize = v.size_value;
          if (v.price_override_usd !== null) {
            basePriceUsd = Number(v.price_override_usd);
          }
        }
      }
    }

    const { amount: unitPrice, currency: finalCurrency } = convertUsdPrice(
      basePriceUsd,
      activeCurrency
    );
    const formattedPrice =
      basePriceUsd > 0 ? formatCurrencyAmount(unitPrice, finalCurrency) : 'Upon Request';

    const message = buildWhatsAppOrderMessage({
      productTitle: resolvedTitle,
      sku: resolvedSku,
      colorName: resolvedColor,
      sizeValue: resolvedSize,
      quantity: input.quantity,
      currencyCode: finalCurrency.currencyCode,
      formattedPrice,
      productUrl: input.canonicalUrl,
      targetCountry: input.targetCountry,
      brandName: storeSettings.storeName,
    });

    const deepLink = buildWhatsAppDeepLink(message, storeSettings.whatsappNumber);

    // 3. Optional server-side telemetry logging when service-role key is provisioned
    let intentId: string | null = null;
    if (input.productId && process.env.SUPABASE_SERVICE_ROLE_KEY && basePriceUsd > 0) {
      const { createAdminClient } = await import('@/lib/supabase/admin');
      const admin = createAdminClient();
      const { data: inserted } = await (admin
        .from('whatsapp_order_intents') as unknown as {
          insert: (row: Record<string, unknown>) => {
            select: (cols: string) => {
              maybeSingle: () => Promise<{ data: { id: string } | null }>;
            };
          };
        })
        .insert({
          product_id: input.productId,
          variant_id: input.variantId || null,
          country_code: input.targetCountry,
          currency_code: finalCurrency.currencyCode,
          price_at_click: unitPrice,
          generated_message: message,
          user_agent: request.headers.get('user-agent') || null,
          is_contacted_by_sales: false,
        })
        .select('id')
        .maybeSingle();

      if (inserted?.id) {
        intentId = inserted.id;
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          intentId,
          currency: finalCurrency.currencyCode,
          unitPrice,
          formattedPrice,
          deepLink,
          recordedAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[API /api/v1/whatsapp-order] Unexpected error occurred', err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Unable to prepare WhatsApp order link at this time.',
        },
      },
      { status: 500 }
    );
  }
}
