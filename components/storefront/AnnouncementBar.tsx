'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';

interface AnnouncementBarProps {
  onOpenCurrencySelector?: () => void;
  activeCountryName?: string;
  activeCurrencyCode?: string;
}

export function AnnouncementBar({
  onOpenCurrencySelector,
  activeCountryName = 'United States',
  activeCurrencyCode = 'USD',
}: AnnouncementBarProps) {
  return (
    <div className="bg-[#F8F7F5] text-brand-muted text-[11px] font-sans tracking-wider border-b border-[#EAE8E5] transition-colors">
      <div className="container mx-auto px-4 py-2 flex items-center justify-between">
        {/* Left / Center: Shipping Notice */}
        <div className="mx-auto sm:mx-0 text-center sm:text-left text-brand-muted font-normal">
          <span>International shipping information will be announced soon.</span>
        </div>

        {/* Right: Currency / Country Selector Trigger */}
        <div className="hidden sm:flex items-center gap-4 text-brand-muted">
          <button
            onClick={onOpenCurrencySelector}
            className="hover:text-brand-onyx transition-colors inline-flex items-center gap-1 focus:outline-none"
            aria-label="Change destination country and currency"
          >
            <span className="text-[11px]">Deliver to:</span>
            <span className="text-brand-onyx font-medium">
              {activeCountryName} ({activeCurrencyCode})
            </span>
          </button>
          <span className="text-[#EAE8E5]">|</span>
          <a
            href="https://wa.me/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-brand-onyx transition-colors text-[11px]"
            title="VIP Styling & Concierge via WhatsApp"
          >
            <span>Concierge</span>
          </a>
        </div>
      </div>
    </div>
  );
}
