import { SUPPORTED_CURRENCIES } from '@/lib/constants';
import type { SupportedCurrency } from '@/types/currency.types';

export interface ActiveCurrencyRate {
  currencyCode: SupportedCurrency;
  currencyName: string;
  symbol: string;
  exchangeRateToUsd: number;
  safetyBufferPct: number;
  decimalPlaces: number;
  isActive: boolean;
}

/**
 * Default safe base currency (USD only).
 * GBP, AED, and CAD are intentionally NOT marked active here unless
 * confirmed active in Supabase `currency_rates`.
 */
export const BASE_USD_CURRENCY: ActiveCurrencyRate = {
  currencyCode: 'USD',
  currencyName: SUPPORTED_CURRENCIES.USD.name,
  symbol: SUPPORTED_CURRENCIES.USD.symbol,
  exchangeRateToUsd: 1.0,
  safetyBufferPct: 0.0,
  decimalPlaces: 2,
  isActive: true,
};

/**
 * Convert a base USD price using an active Supabase currency rate.
 * If the currency is inactive or missing, falls back to base USD.
 */
export function convertUsdPrice(
  basePriceUsd: number,
  currencyRate?: ActiveCurrencyRate | null
): { amount: number; currency: ActiveCurrencyRate } {
  if (!currencyRate || !currencyRate.isActive || currencyRate.currencyCode === 'USD') {
    return {
      amount: roundToDecimals(basePriceUsd, BASE_USD_CURRENCY.decimalPlaces),
      currency: BASE_USD_CURRENCY,
    };
  }

  const multiplier = 1 + (currencyRate.safetyBufferPct || 0) / 100;
  const converted = basePriceUsd * currencyRate.exchangeRateToUsd * multiplier;

  return {
    amount: roundToDecimals(converted, currencyRate.decimalPlaces),
    currency: currencyRate,
  };
}

/**
 * Format an amount with the currency's symbol and configured decimal places.
 */
export function formatCurrencyAmount(
  amount: number,
  currency: Pick<ActiveCurrencyRate, 'currencyCode' | 'symbol' | 'decimalPlaces'>
): string {
  const fixed = amount.toLocaleString('en-US', {
    minimumFractionDigits: currency.decimalPlaces,
    maximumFractionDigits: currency.decimalPlaces,
  });

  if (currency.currencyCode === 'AED') {
    return `AED ${fixed}`;
  }
  return `${currency.symbol}${fixed}`;
}

/**
 * Convert and format a base USD price in a single call.
 */
export function formatUsdPrice(
  basePriceUsd: number,
  currencyRate?: ActiveCurrencyRate | null
): string {
  const { amount, currency } = convertUsdPrice(basePriceUsd, currencyRate);
  return formatCurrencyAmount(amount, currency);
}

function roundToDecimals(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
