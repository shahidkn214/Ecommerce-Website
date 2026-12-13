import { z } from 'zod';

export const ProfileUpdateSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  whatsappNumber: z.string().trim().max(50).optional().or(z.literal('')),
  countryCode: z.enum(['US', 'GB', 'AE', 'CA']).default('US'),
});

export const AddressInputSchema = z.object({
  addressLine1: z.string().trim().min(3, 'Street address is required').max(255),
  addressLine2: z.string().trim().max(255).optional().or(z.literal('')),
  city: z.string().trim().min(1, 'City is required').max(100),
  stateProvince: z.string().trim().min(1, 'State / Province is required').max(100),
  postalCode: z.string().trim().min(2, 'Postal code is required').max(30),
  countryCode: z.enum(['US', 'GB', 'AE', 'CA']),
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  isDefaultShipping: z.boolean().default(false),
  isDefaultBilling: z.boolean().default(false),
});

export const WishlistMutationSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
});

export const CartMergeSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .max(50)
    .default([]),
});

export type ProfileUpdateInput = z.infer<typeof ProfileUpdateSchema>;
export type AddressInput = z.infer<typeof AddressInputSchema>;
export type WishlistMutationInput = z.infer<typeof WishlistMutationSchema>;
export type CartMergeInput = z.infer<typeof CartMergeSchema>;
