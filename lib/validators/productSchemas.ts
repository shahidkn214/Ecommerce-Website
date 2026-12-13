import { z } from 'zod';

// Query parameters for product list API & search
export const ProductListQuerySchema = z.object({
  category: z.string().optional(), // category slug e.g. 'handbags'
  search: z.string().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).optional(),
  page: z
    .string()
    .optional()
    .transform((val) => (val ? Math.max(1, parseInt(val, 10) || 1) : 1)),
  pageSize: z
    .string()
    .optional()
    .transform((val) => (val ? Math.min(50, Math.max(1, parseInt(val, 10) || 12)) : 12)),
});

export type ProductListQuery = z.infer<typeof ProductListQuerySchema>;
