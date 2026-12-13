import { z } from 'zod';

export const PRODUCT_STATUS_VALUES = ['DRAFT', 'ACTIVE', 'ARCHIVED'] as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'avif'] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const AdminVariantInputSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z
    .string()
    .trim()
    .min(2, 'SKU is required')
    .max(100)
    .regex(/^[A-Za-z0-9_-]+$/, 'SKU may only contain letters, numbers, hyphens, and underscores'),
  barcode: z.string().trim().max(100).optional().nullable(),
  colorName: z.string().trim().min(1, 'Color name is required').max(80),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color hex must be a 6-digit hex code (e.g. #171717)'),
  sizeValue: z.string().trim().min(1, 'Size is required').max(40),
  sizeSystem: z.string().trim().min(1).max(20).default('EU'),
  stockQuantity: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  lowStockThreshold: z.coerce.number().int().min(0).default(3),
  priceOverrideUsd: z.coerce.number().min(0).optional().nullable(),
  weightGrams: z.coerce.number().int().min(0).default(800),
  isAvailable: z.boolean().default(true),
});

export const AdminImageInputSchema = z.object({
  id: z.string().uuid().optional(),
  imageUrl: z.string().trim().min(1, 'Image URL is required').max(1000),
  altText: z.string().trim().min(1, 'Alt text is required').max(255),
  displayOrder: z.coerce.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
});

export const AdminProductInputSchema = z
  .object({
    categoryId: z.string().uuid('Valid category is required'),
    title: z.string().trim().min(2, 'Product title is required').max(255),
    slug: z
      .string()
      .trim()
      .min(2, 'Slug is required')
      .max(280)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
    shortDescription: z.string().trim().max(500).optional().nullable(),
    description: z.string().trim().min(5, 'Description is required').max(10000),
    basePriceUsd: z.coerce.number().min(0, 'Price must be >= 0'),
    compareAtPriceUsd: z.coerce.number().min(0).optional().nullable(),
    primaryMaterial: z.string().trim().max(150).optional().nullable(),
    hardwareFinish: z.string().trim().max(100).optional().nullable(),
    countryOfOrigin: z.string().trim().max(100).optional().nullable(),
    careInstructions: z.string().trim().max(2000).optional().nullable(),
    isFeatured: z.boolean().default(false),
    status: z.enum(PRODUCT_STATUS_VALUES).default('DRAFT'),
    metaTitle: z.string().trim().max(255).optional().nullable(),
    metaDescription: z.string().trim().max(500).optional().nullable(),
    variants: z
      .array(AdminVariantInputSchema)
      .min(1, 'At least one product variant is required')
      .max(50),
    images: z.array(AdminImageInputSchema).max(20).default([]),
  })
  .refine(
    (data) =>
      data.compareAtPriceUsd === null ||
      data.compareAtPriceUsd === undefined ||
      data.compareAtPriceUsd >= data.basePriceUsd,
    {
      message: 'Compare-at price must be greater than or equal to base price.',
      path: ['compareAtPriceUsd'],
    }
  );

export type AdminProductInput = z.infer<typeof AdminProductInputSchema>;
export type AdminVariantInput = z.infer<typeof AdminVariantInputSchema>;
export type AdminImageInput = z.infer<typeof AdminImageInputSchema>;

export const AdminCategoryInputSchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(100),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  description: z.string().trim().max(1000).optional().nullable(),
  bannerImageUrl: z.string().trim().max(1000).optional().nullable().or(z.literal('')),
  displayOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  showInHeader: z.boolean().default(false),
  showInFooter: z.boolean().default(false),
});

export type AdminCategoryInput = z.infer<typeof AdminCategoryInputSchema>;

export const ORDER_STATUS_VALUES = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'IN_PRODUCTION',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
] as const;

export const PAYMENT_STATUS_VALUES = ['UNPAID', 'PAID', 'FAILED', 'REFUNDED'] as const;

export const AdminOrderUpdateSchema = z.object({
  status: z.enum(ORDER_STATUS_VALUES),
  paymentStatus: z.enum(PAYMENT_STATUS_VALUES),
  carrierName: z.string().trim().max(100).optional().nullable(),
  trackingNumber: z.string().trim().max(150).optional().nullable(),
  trackingUrl: z
    .string()
    .trim()
    .url('Tracking URL must be a valid URL')
    .max(500)
    .optional()
    .nullable()
    .or(z.literal('')),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
});

export type AdminOrderUpdateInput = z.infer<typeof AdminOrderUpdateSchema>;

export const AdminStockUpdateSchema = z.object({
  stockQuantity: z.coerce
    .number({ invalid_type_error: 'Stock quantity must be a valid integer.' })
    .int('Stock quantity must be a whole number.')
    .min(0, 'Stock quantity cannot be negative.')
    .max(1000000, 'Stock quantity is out of range.'),
  lowStockThreshold: z.coerce
    .number({ invalid_type_error: 'Low stock threshold must be a valid integer.' })
    .int('Low stock threshold must be a whole number.')
    .min(0, 'Low stock threshold cannot be negative.')
    .max(100000, 'Low stock threshold is out of range.')
    .optional(),
  reason: z
    .string()
    .trim()
    .min(2, 'Please provide a brief reason for this adjustment.')
    .max(300, 'Reason must be 300 characters or fewer.')
    .default('Manual admin stock adjustment'),
});

export type AdminStockUpdateInput = z.infer<typeof AdminStockUpdateSchema>;

export const STORE_CURRENCY_VALUES = ['USD', 'GBP', 'AED', 'CAD'] as const;
export const STORE_COUNTRY_VALUES = ['US', 'GB', 'AE', 'CA'] as const;

export const AdminStoreSettingsSchema = z.object({
  contactEmail: z
    .string()
    .trim()
    .email('Please enter a valid contact email')
    .max(255)
    .optional()
    .nullable()
    .or(z.literal('')),
  contactPhone: z.string().trim().max(50).optional().nullable(),
  whatsappNumber: z.string().trim().max(50).optional().nullable(),
  defaultCurrency: z.enum(STORE_CURRENCY_VALUES).default('USD'),
  activeCurrencies: z
    .array(z.enum(STORE_CURRENCY_VALUES))
    .min(1, 'At least one active currency is required')
    .default(['USD', 'GBP', 'AED', 'CAD']),
  storeCountry: z.enum(STORE_COUNTRY_VALUES).default('US'),
  timezone: z.string().trim().min(2).max(64).default('UTC'),
  locale: z.string().trim().min(2).max(20).default('en-US'),
  minimumOrderAmountUsd: z.coerce
    .number({ invalid_type_error: 'Minimum order amount must be a valid number.' })
    .min(0, 'Minimum order amount cannot be negative.')
    .max(100000, 'Minimum order amount is out of range.')
    .default(0),
  allowGuestCheckout: z.boolean().default(true),
  whatsappOrderingEnabled: z.boolean().default(true),
});

export type AdminStoreSettingsInput = z.infer<typeof AdminStoreSettingsSchema>;
