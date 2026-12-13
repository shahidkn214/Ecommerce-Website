'use client';

import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { BRAND_CONFIG } from '@/lib/constants';
import { useStoreSettings } from './StoreSettingsContext';
import {
  buildWhatsAppDeepLink,
  buildWhatsAppOrderMessage,
} from '@/lib/whatsapp/messageGenerator';
import type { SupportedCountry, SupportedCurrency } from '@/types/currency.types';
import { Perspective3DCard } from './Perspective3DCard';

export interface WhatsAppOrderPayload {
  productId?: string;
  variantId?: string;
  productTitle: string;
  sku?: string;
  colorName?: string;
  sizeValue?: string;
  quantity?: number;
  currencyCode: SupportedCurrency;
  formattedPrice: string;
  targetCountry?: SupportedCountry;
  productUrl?: string;
}

interface WhatsAppCTAProps {
  productTitle?: string;
  variantInfo?: string;
  orderPayload?: WhatsAppOrderPayload;
  className?: string;
  variant?: 'button' | 'card' | 'badge';
}

export function WhatsAppCTA({
  productTitle,
  variantInfo,
  orderPayload,
  className = '',
  variant = 'button',
}: WhatsAppCTAProps) {
  const [isOpening, setIsOpening] = useState(false);
  const storeSettings = useStoreSettings();
  if (!storeSettings.whatsappOrderingEnabled) {
    return null;
  }

  const brandName = storeSettings.storeName || BRAND_CONFIG.name;

  const fallbackMessage = orderPayload
    ? buildWhatsAppOrderMessage({ ...orderPayload, brandName })
    : productTitle
    ? `Hello ${brandName}, I would like to inquire about: ${productTitle}${variantInfo ? ` (${variantInfo})` : ''}.`
    : `Hello ${brandName}, I would like to inquire about your collections.`;

  const waUrl = buildWhatsAppDeepLink(fallbackMessage, storeSettings.whatsappNumber);

  const handleOrderClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!orderPayload) return; // Allow standard anchor navigation for general concierge CTA

    e.preventDefault();
    if (isOpening) return;
    setIsOpening(true);

    // Open WhatsApp synchronously on click so mobile/desktop browsers never block the popup
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    // Log & validate telemetry non-blockingly in the background
    fetch('/api/v1/whatsapp-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        productId: orderPayload.productId,
        variantId: orderPayload.variantId,
        productTitle: orderPayload.productTitle,
        sku: orderPayload.sku,
        colorName: orderPayload.colorName,
        sizeValue: orderPayload.sizeValue,
        quantity: orderPayload.quantity ?? 1,
        targetCountry: orderPayload.targetCountry ?? 'US',
        currency: orderPayload.currencyCode,
        canonicalUrl: orderPayload.productUrl,
      }),
    })
      .catch(() => {})
      .finally(() => {
        setIsOpening(false);
      });
  };

  if (variant === 'card') {
    return (
      <Perspective3DCard
        maxTilt={3}
        scaleOnHover={1.005}
        glareOpacity={0.12}
        className={`rounded-[15px] shadow-[0_20px_44px_-14px_rgba(62,69,76,0.22)] ${className}`}
      >
        <div className="py-8 px-6 md:px-10 rounded-[15px] bg-[#3e454c] text-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <span className="text-[10px] font-sans uppercase tracking-[0.22em] text-[#e5bc41] font-semibold block">
                Personal Shopping Assistance
              </span>
              <h4 className="font-serif text-xl sm:text-2xl text-white font-normal">
                Private Concierge via WhatsApp
              </h4>
              <p className="text-xs text-white/80 leading-relaxed font-sans">
                Inquire regarding sizing, Italian leather care, or international express delivery directly with our atelier specialists.
              </p>
            </div>
            <div className="shrink-0">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#e5bc41] hover:bg-[#d8af34] text-[#3e454c] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors duration-200 shadow-sm"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
                <span>Contact Concierge</span>
              </a>
            </div>
          </div>
        </div>
      </Perspective3DCard>
    );
  }

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleOrderClick}
      className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors duration-200 ${
        isOpening ? 'opacity-75 pointer-events-none' : ''
      } ${className}`}
      title="Inquire or order via WhatsApp Concierge"
    >
      <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
      <span>{isOpening ? 'Preparing WhatsApp...' : 'Order on WhatsApp'}</span>
    </a>
  );
}
