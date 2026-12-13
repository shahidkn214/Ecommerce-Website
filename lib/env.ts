import { z } from 'zod';

// Public schema: safe for both client and server environments
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default('http://localhost:3000'),
  NEXT_PUBLIC_DEFAULT_COUNTRY: z.enum(['US', 'GB', 'AE', 'CA']).default('US'),
  NEXT_PUBLIC_DEFAULT_CURRENCY: z.enum(['USD', 'GBP', 'AED', 'CAD']).default('USD'),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().default('https://placeholder.supabase.co'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).default('placeholder-anon-key'),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.string().default('+1234567890'),
});

// Server-only schema: contains privileged secrets and internal configuration
const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  CURRENCY_SAFETY_BUFFER_PCT: z.coerce.number().default(2.0),
  CRON_SECRET_KEY: z.string().optional(),
  ADMIN_JWT_SECRET: z.string().optional(),
  EMAIL_PROVIDER: z.enum(['disabled', 'resend', 'mock']).default('disabled'),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM_ADDRESS: z.string().email().optional(),
  EMAIL_BRAND_NAME: z.string().min(1).optional(),
});

export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_DEFAULT_COUNTRY: process.env.NEXT_PUBLIC_DEFAULT_COUNTRY,
  NEXT_PUBLIC_DEFAULT_CURRENCY: process.env.NEXT_PUBLIC_DEFAULT_CURRENCY,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
});

export const serverEnv = typeof window === 'undefined'
  ? serverEnvSchema.parse({
      ...publicEnv,
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
      CURRENCY_SAFETY_BUFFER_PCT: process.env.CURRENCY_SAFETY_BUFFER_PCT,
      CRON_SECRET_KEY: process.env.CRON_SECRET_KEY,
      ADMIN_JWT_SECRET: process.env.ADMIN_JWT_SECRET,
      EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
      RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
      EMAIL_FROM_ADDRESS: process.env.EMAIL_FROM_ADDRESS || undefined,
      EMAIL_BRAND_NAME: process.env.EMAIL_BRAND_NAME || undefined,
    })
  : (publicEnv as unknown as z.infer<typeof serverEnvSchema>);

// Backward compatibility default
export const env = serverEnv;
