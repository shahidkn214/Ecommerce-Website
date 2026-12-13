import { z } from 'zod';

export const CartItemInputSchema = z.object({
  variantId: z.string().uuid('Invalid variant ID'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(20, 'Maximum 20 per item'),
});

export const CartPatchInputSchema = z.object({
  variantId: z.string().uuid('Invalid variant ID'),
  quantity: z.number().int().min(0, 'Quantity cannot be negative').max(20, 'Maximum 20 per item'),
});

export const CartSyncInputSchema = z.object({
  currency: z.enum(['USD', 'GBP', 'AED', 'CAD']).default('USD'),
  items: z.array(CartItemInputSchema).max(50).default([]),
});

export const CreateCheckoutSchema = z.object({
  customer: z.object({
    email: z.string().trim().email('Please enter a valid email address'),
    firstName: z.string().trim().min(1, 'First name is required').max(100),
    lastName: z.string().trim().min(1, 'Last name is required').max(100),
    phone: z.string().trim().min(6, 'Valid phone number is required').max(50),
  }),
  shippingAddress: z.object({
    addressLine1: z.string().trim().min(3, 'Street address is required').max(255),
    addressLine2: z.string().trim().max(255).optional(),
    city: z.string().trim().min(1, 'City is required').max(100),
    stateProvince: z.string().trim().min(1, 'State / Province is required').max(100),
    postalCode: z.string().trim().min(2, 'Postal code is required').max(30),
    countryCode: z.enum(['US', 'GB', 'AE', 'CA']),
  }),
  currency: z.enum(['USD', 'GBP', 'AED', 'CAD']).default('USD'),
  items: z.array(CartItemInputSchema).min(1, 'Your shopping bag is empty').max(50),
  customerNotes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
});

export type CartItemInput = z.infer<typeof CartItemInputSchema>;
export type CartPatchInput = z.infer<typeof CartPatchInputSchema>;
export type CartSyncInput = z.infer<typeof CartSyncInputSchema>;
export type CreateCheckoutInput = z.infer<typeof CreateCheckoutSchema>;
