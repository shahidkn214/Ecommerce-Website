import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SUPPORTED_CURRENCIES } from './constants';
import { SupportedCurrency } from '@/types/currency.types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format price according to active currency standards
 */
export function formatCurrency(
  amountUsd: number,
  currency: SupportedCurrency = 'USD',
  overrideRates?: Record<SupportedCurrency, number>
): string {
  const config = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES.USD;
  const rate = overrideRates?.[currency] ?? config.rateToUsd;
  const bufferMultiplier = 1 + (config.bufferPct / 100);
  const convertedAmount = amountUsd * rate * bufferMultiplier;

  // Psychological rounding: whole number for AED or standard 2-decimal for USD/GBP/CAD
  if (currency === 'AED') {
    const rounded = Math.ceil(convertedAmount);
    return `${config.symbol} ${rounded.toLocaleString()}`;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: config.code,
    minimumFractionDigits: config.decimalPlaces,
    maximumFractionDigits: config.decimalPlaces,
  }).format(convertedAmount);
}

/**
 * Clean slugify utility for URLs
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
