import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { SupportedCurrency } from '@/types/currency.types';
import { BASE_USD_CURRENCY, type ActiveCurrencyRate } from '@/lib/currency/formatCurrency';

export const dynamic = 'force-dynamic';

interface CurrencyRateRow {
  currency_code: string;
  currency_name: string;
  symbol: string;
  exchange_rate_to_usd: number;
  safety_buffer_pct: number;
  decimal_places: number;
  is_active: boolean;
  last_updated_at: string;
}

const VALID_CODES = new Set<SupportedCurrency>(['USD', 'GBP', 'AED', 'CAD']);

export async function GET() {
  try {
    const supabase = await createClient();

    // Respect is_active in Supabase: only return active currencies
    const { data, error } = await supabase
      .from('currency_rates')
      .select(
        'currency_code, currency_name, symbol, exchange_rate_to_usd, safety_buffer_pct, decimal_places, is_active, last_updated_at'
      )
      .eq('is_active', true)
      .order('currency_code', { ascending: true });

    if (error) {
      console.warn('[API /api/v1/currencies] Database query notice:', error.message);
      return NextResponse.json(
        {
          success: true,
          data: [BASE_USD_CURRENCY],
          meta: {
            timestamp: new Date().toISOString(),
            baseCurrency: 'USD',
            source: 'fallback_base_usd',
          },
        },
        { status: 200 }
      );
    }

    const rows = (data || []) as CurrencyRateRow[];
    const formatted: ActiveCurrencyRate[] = rows
      .filter((r): r is CurrencyRateRow & { currency_code: SupportedCurrency } =>
        VALID_CODES.has(r.currency_code as SupportedCurrency)
      )
      .map((r) => ({
        currencyCode: r.currency_code,
        currencyName: r.currency_name,
        symbol: r.symbol,
        exchangeRateToUsd: Number(r.exchange_rate_to_usd),
        safetyBufferPct: Number(r.safety_buffer_pct),
        decimalPlaces: Number(r.decimal_places),
        isActive: Boolean(r.is_active),
      }));

    // Ensure USD is always present as base currency
    const hasUsd = formatted.some((c) => c.currencyCode === 'USD');
    const result = hasUsd ? formatted : [BASE_USD_CURRENCY, ...formatted];

    return NextResponse.json(
      {
        success: true,
        data: result,
        meta: {
          timestamp: new Date().toISOString(),
          baseCurrency: 'USD',
          activeCount: result.length,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API /api/v1/currencies] Unexpected error occurred', err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred while retrieving currency rates.',
        },
      },
      { status: 500 }
    );
  }
}
