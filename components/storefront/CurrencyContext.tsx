'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { DEFAULT_COUNTRY, SUPPORTED_COUNTRIES } from '@/lib/constants';
import {
  BASE_USD_CURRENCY,
  formatUsdPrice,
  type ActiveCurrencyRate,
} from '@/lib/currency/formatCurrency';
import type { SupportedCountry, SupportedCurrency } from '@/types/currency.types';

interface CurrencyContextValue {
  country: SupportedCountry;
  setCountry: (country: SupportedCountry) => void;
  activeCurrencies: ActiveCurrencyRate[];
  activeCurrency: ActiveCurrencyRate;
  isCurrencyActive: (code: SupportedCurrency) => boolean;
  formatPrice: (basePriceUsd: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  country: DEFAULT_COUNTRY,
  setCountry: () => {},
  activeCurrencies: [BASE_USD_CURRENCY],
  activeCurrency: BASE_USD_CURRENCY,
  isCurrencyActive: (code) => code === 'USD',
  formatPrice: (usd) => formatUsdPrice(usd, BASE_USD_CURRENCY),
});

const STORAGE_KEY = 'maison_country';

let currenciesCache: ActiveCurrencyRate[] | null = null;
let currenciesInFlight: Promise<ActiveCurrencyRate[] | null> | null = null;

function fetchActiveCurrenciesOnce(): Promise<ActiveCurrencyRate[] | null> {
  if (currenciesCache) return Promise.resolve(currenciesCache);
  if (currenciesInFlight) return currenciesInFlight;

  currenciesInFlight = fetch('/api/v1/currencies')
    .then((res) => (res.ok ? res.json() : null))
    .then((json) => {
      if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
        currenciesCache = json.data as ActiveCurrencyRate[];
        return currenciesCache;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      currenciesInFlight = null;
    });

  return currenciesInFlight;
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [country, setCountryState] = useState<SupportedCountry>(DEFAULT_COUNTRY);
  const [activeCurrencies, setActiveCurrencies] = useState<ActiveCurrencyRate[]>([
    BASE_USD_CURRENCY,
  ]);

  // Load saved country from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as SupportedCountry | null;
      if (saved && saved in SUPPORTED_COUNTRIES) {
        setCountryState(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Fetch active currencies from Supabase-backed API (respects is_active)
  useEffect(() => {
    let cancelled = false;
    fetchActiveCurrenciesOnce().then((data) => {
      if (!cancelled && data) {
        setActiveCurrencies(data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setCountry = useCallback((next: SupportedCountry) => {
    setCountryState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=2592000; SameSite=Lax`;
    } catch {
      // Ignore storage errors
    }
  }, []);

  const targetCurrencyCode =
    SUPPORTED_COUNTRIES[country]?.defaultCurrency || 'USD';

  const activeCurrency = useMemo(() => {
    const matched = activeCurrencies.find(
      (c) => c.currencyCode === targetCurrencyCode && c.isActive
    );
    return matched || BASE_USD_CURRENCY;
  }, [activeCurrencies, targetCurrencyCode]);

  const isCurrencyActive = useCallback(
    (code: SupportedCurrency) =>
      activeCurrencies.some((c) => c.currencyCode === code && c.isActive),
    [activeCurrencies]
  );

  const formatPrice = useCallback(
    (basePriceUsd: number) => formatUsdPrice(basePriceUsd, activeCurrency),
    [activeCurrency]
  );

  const value = useMemo(
    () => ({
      country,
      setCountry,
      activeCurrencies,
      activeCurrency,
      isCurrencyActive,
      formatPrice,
    }),
    [country, setCountry, activeCurrencies, activeCurrency, isCurrencyActive, formatPrice]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
