'use client';

import React from 'react';
import { X, Check, Globe } from 'lucide-react';
import { SUPPORTED_COUNTRIES } from '@/lib/constants';
import { SupportedCountry } from '@/types/currency.types';
import { useCurrency } from './CurrencyContext';

interface CurrencySelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCountry?: SupportedCountry;
  onSelectCountry?: (country: SupportedCountry) => void;
}

export function CurrencySelectorModal({
  isOpen,
  onClose,
  selectedCountry = 'US',
  onSelectCountry,
}: CurrencySelectorModalProps) {
  const { isCurrencyActive } = useCurrency();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="bg-brand-alabaster border border-brand-border rounded-2xl max-w-md w-full p-6 md:p-8 shadow-2xl relative"
        role="dialog"
        aria-modal="true"
        aria-labelledby="currency-modal-title"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-brand-muted hover:text-brand-onyx transition-colors p-1 rounded-full focus:outline-none focus:ring-1 focus:ring-brand-gold"
          aria-label="Close country and currency selector"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2 mb-2 text-brand-gold">
          <Globe className="w-4 h-4" />
          <span className="text-[10px] uppercase tracking-widest-luxury font-sans font-semibold">
            Regional Preferences
          </span>
        </div>
        <h2 id="currency-modal-title" className="text-2xl font-serif text-brand-onyx mb-2 tracking-tight-luxury">
          Select Destination & Currency
        </h2>
        <p className="text-xs text-brand-muted font-sans mb-6 leading-relaxed">
          Select your shipping country. Available currencies are updated to match your regional delivery zone.
        </p>

        {/* Country Options Grid */}
        <div className="space-y-2.5 mb-6">
          {(Object.values(SUPPORTED_COUNTRIES)).map((item) => {
            const isSelected = selectedCountry === item.code;
            return (
              <button
                key={item.code}
                onClick={() => {
                  onSelectCountry?.(item.code);
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'border-brand-onyx bg-white shadow-sm ring-1 ring-brand-onyx'
                    : 'border-brand-border bg-brand-cashmere/40 hover:bg-white hover:border-brand-gold/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded bg-[#3e454c]/10 text-[#3e454c] text-xs font-sans font-semibold flex items-center justify-center tracking-wider shrink-0">
                    {item.code}
                  </span>
                  <div>
                    <span className="block text-sm font-sans font-medium text-brand-onyx">
                      {item.name}
                    </span>
                    <span className="block text-xs text-brand-muted">
                      {isCurrencyActive(item.defaultCurrency) ? (
                        <>
                          Active Currency:{' '}
                          <strong className="text-brand-charcoal">{item.defaultCurrency}</strong>
                        </>
                      ) : (
                        <>
                          Billed in <strong className="text-brand-charcoal">USD</strong> ({item.defaultCurrency} rate pending)
                        </>
                      )}
                    </span>
                  </div>
                </div>
                {isSelected ? (
                  <Check className="w-4 h-4 text-brand-onyx" />
                ) : (
                  <span className="text-xs text-brand-muted uppercase tracking-wider">Select</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Informational Disclaimer Footer */}
        <div className="pt-4 border-t border-brand-border text-[11px] text-brand-muted leading-normal">
          <p>
            * Prices are presented in your chosen display currency. Final currency conversion logic and live exchange rates will be linked during international checkout integration.
          </p>
        </div>
      </div>
    </div>
  );
}
