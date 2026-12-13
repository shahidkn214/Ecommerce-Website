import { CountryConfig, CurrencyConfig, SupportedCountry, SupportedCurrency } from '@/types/currency.types';

export const SUPPORTED_CURRENCIES: Record<SupportedCurrency, CurrencyConfig> = {
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    rateToUsd: 1.0,
    bufferPct: 0.0,
    decimalPlaces: 2,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    rateToUsd: 0.785,
    bufferPct: 2.0,
    decimalPlaces: 2,
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    name: 'UAE Dirham',
    rateToUsd: 3.6725,
    bufferPct: 1.5,
    decimalPlaces: 2,
  },
  CAD: {
    code: 'CAD',
    symbol: 'CA$',
    name: 'Canadian Dollar',
    rateToUsd: 1.395,
    bufferPct: 2.0,
    decimalPlaces: 2,
  },
};

export const SUPPORTED_COUNTRIES: Record<SupportedCountry, CountryConfig> = {
  US: {
    code: 'US',
    name: 'United States',
    defaultCurrency: 'USD',
    locale: 'en-US',
    flagEmoji: 'US',
  },
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    defaultCurrency: 'GBP',
    locale: 'en-GB',
    flagEmoji: 'GB',
  },
  AE: {
    code: 'AE',
    name: 'United Arab Emirates',
    defaultCurrency: 'AED',
    locale: 'en-AE',
    flagEmoji: 'AE',
  },
  CA: {
    code: 'CA',
    name: 'Canada',
    defaultCurrency: 'CAD',
    locale: 'en-CA',
    flagEmoji: 'CA',
  },
};

export const DEFAULT_COUNTRY: SupportedCountry = 'US';
export const DEFAULT_CURRENCY: SupportedCurrency = 'USD';

export const BRAND_CONFIG = {
  name: 'Maison Élan',
  tagline: 'Artisan Luxury Footwear & Handbags',
  description: 'Handcrafted luxury women’s leather handbags, stilettos, pumps, and sandals for discerning international clientele.',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  supportEmail: 'concierge@example.com', // Sample placeholder [Pending Brand Confirmation]
  defaultWhatsAppNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '+1234567890',
};

/**
 * Resolves a non-localhost production base URL for SEO metadata, robots.txt, and sitemap.xml.
 */
export function getProductionSiteUrl(): string {
  const candidate = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (
    candidate &&
    /^https?:\/\//i.test(candidate) &&
    !/(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(candidate)
  ) {
    return candidate;
  }
  return 'https://maisonelan.com';
}
