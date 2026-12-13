'use client';

import React, { createContext, useContext } from 'react';
import { BRAND_CONFIG, DEFAULT_COUNTRY, DEFAULT_CURRENCY } from '@/lib/constants';
import type { PublicStoreSettings } from '@/lib/data/storeSettings';

const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  storeName: BRAND_CONFIG.name,
  storeLogoUrl: '/images/brand-icon.png',
  storeDescription: BRAND_CONFIG.description,
  contactEmail: '',
  contactPhone: BRAND_CONFIG.defaultWhatsAppNumber,
  whatsappNumber: BRAND_CONFIG.defaultWhatsAppNumber,
  defaultCurrency: DEFAULT_CURRENCY,
  storeCountry: DEFAULT_COUNTRY,
  minimumOrderAmountUsd: 0,
  allowGuestCheckout: true,
  whatsappOrderingEnabled: true,
};

const StoreSettingsContext = createContext<PublicStoreSettings>(DEFAULT_PUBLIC_SETTINGS);

export function StoreSettingsProvider({
  settings,
  children,
}: {
  settings?: PublicStoreSettings;
  children: React.ReactNode;
}) {
  return (
    <StoreSettingsContext.Provider value={settings ?? DEFAULT_PUBLIC_SETTINGS}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings(): PublicStoreSettings {
  return useContext(StoreSettingsContext);
}
