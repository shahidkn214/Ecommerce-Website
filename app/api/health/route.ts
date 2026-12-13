import { NextResponse } from 'next/server';
import { BRAND_CONFIG, SUPPORTED_COUNTRIES, SUPPORTED_CURRENCIES } from '@/lib/constants';

export async function GET() {
  const timestamp = new Date().toISOString();

  // Basic environment validation
  const envStatus = {
    siteUrl: !!process.env.NEXT_PUBLIC_SITE_URL,
    supabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    whatsAppNumber: !!process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  };

  return NextResponse.json(
    {
      success: true,
      data: {
        status: 'OPERATIONAL',
        phase: 'PHASE_1_FOUNDATION',
        brand: BRAND_CONFIG.name,
        timestamp,
        supportedCountries: Object.keys(SUPPORTED_COUNTRIES),
        supportedCurrencies: Object.keys(SUPPORTED_CURRENCIES),
        environment: {
          nodeEnv: process.env.NODE_ENV || 'development',
          configLoaded: envStatus,
        },
      },
      meta: {
        timestamp,
        service: 'luxury-fashion-api',
      },
    },
    { status: 200 }
  );
}
