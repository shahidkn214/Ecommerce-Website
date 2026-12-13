import { BRAND_CONFIG } from '@/lib/constants';
import type { SupportedCountry, SupportedCurrency } from '@/types/currency.types';

export interface WhatsAppOrderMessageInput {
  productTitle: string;
  sku?: string;
  colorName?: string;
  sizeValue?: string;
  quantity?: number;
  currencyCode: SupportedCurrency;
  formattedPrice: string;
  productUrl?: string;
  targetCountry?: SupportedCountry;
  brandName?: string;
}

/**
 * Build a clean, structured WhatsApp concierge order message.
 */
export function buildWhatsAppOrderMessage(input: WhatsAppOrderMessageInput): string {
  const brand = (input.brandName || BRAND_CONFIG.name).toUpperCase();
  const lines: string[] = [
    `*${brand} — PRIVATE ORDER INQUIRY*`,
    '',
    `Piece: ${input.productTitle}`,
  ];

  if (input.sku) lines.push(`Variant SKU: ${input.sku}`);
  if (input.colorName) lines.push(`Color: ${input.colorName}`);
  if (input.sizeValue) lines.push(`Size: ${input.sizeValue}`);
  if (input.quantity && input.quantity > 0) lines.push(`Quantity: ${input.quantity}`);

  lines.push(`Price: ${input.formattedPrice} (${input.currencyCode})`);

  if (input.targetCountry) lines.push(`Destination: ${input.targetCountry}`);
  if (input.productUrl) lines.push(`Product URL: ${input.productUrl}`);

  lines.push('', 'Please assist me with availability and ordering.');
  return lines.join('\n');
}

/**
 * Build a safe wa.me deep link for a structured message.
 */
export function buildWhatsAppDeepLink(message: string, whatsappNumber?: string): string {
  const raw = whatsappNumber?.trim() || BRAND_CONFIG.defaultWhatsAppNumber;
  const baseWaNumber = raw.replace(/[^0-9]/g, '');
  return `https://wa.me/${baseWaNumber}?text=${encodeURIComponent(message)}`;
}
