export type SupportedCurrency = 'USD' | 'GBP' | 'AED' | 'CAD';
export type SupportedCountry = 'US' | 'GB' | 'AE' | 'CA';

export interface CurrencyConfig {
  code: SupportedCurrency;
  symbol: string;
  name: string;
  rateToUsd: number;
  bufferPct: number;
  decimalPlaces: number;
}

export interface CountryConfig {
  code: SupportedCountry;
  name: string;
  defaultCurrency: SupportedCurrency;
  locale: string;
  flagEmoji: string;
}
