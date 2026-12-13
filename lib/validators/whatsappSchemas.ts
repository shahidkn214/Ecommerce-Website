import { z } from 'zod';

export const WhatsAppOrderIntentSchema = z.object({
  productId: z.string().uuid().optional(),
  variantId: z.string().uuid().optional(),
  productTitle: z.string().trim().min(1).max(255),
  sku: z.string().trim().max(100).optional(),
  colorName: z.string().trim().max(80).optional(),
  sizeValue: z.string().trim().max(40).optional(),
  quantity: z.number().int().min(1).max(20).default(1),
  targetCountry: z.enum(['US', 'GB', 'AE', 'CA']).default('US'),
  currency: z.enum(['USD', 'GBP', 'AED', 'CAD']).default('USD'),
  canonicalUrl: z.string().url().max(500).optional(),
});

export type WhatsAppOrderIntentInput = z.infer<typeof WhatsAppOrderIntentSchema>;
