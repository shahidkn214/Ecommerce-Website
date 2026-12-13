import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { DEFAULT_COUNTRY, DEFAULT_CURRENCY, SUPPORTED_COUNTRIES } from '@/lib/constants';
import { SupportedCountry } from '@/types/currency.types';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  // 1. Refresh Supabase Auth session cookies safely when configured
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('placeholder')
  ) {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({
            request: { headers: request.headers },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Protect /admin routes (except /admin/login) at Edge/Middleware level
    const pathname = request.nextUrl.pathname;
    if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
      if (!user) {
        const loginUrl = new URL('/admin/login', request.url);
        loginUrl.searchParams.set('next', pathname);
        return NextResponse.redirect(loginUrl);
      }
      if (user.app_metadata?.role !== 'admin') {
        const deniedUrl = new URL('/admin/login?error=unauthorized', request.url);
        return NextResponse.redirect(deniedUrl);
      }
    }
  }

  // 2. Detect Country via Edge Headers (Vercel or Cloudflare)
  const countryHeader = (
    request.headers.get('x-vercel-ip-country') ||
    request.headers.get('cf-ipcountry') ||
    ''
  ).toUpperCase() as SupportedCountry;

  const existingCountryCookie = request.cookies.get('store_country')?.value as SupportedCountry;
  const existingCurrencyCookie = request.cookies.get('store_currency')?.value;

  const resolvedCountry: SupportedCountry =
    existingCountryCookie && SUPPORTED_COUNTRIES[existingCountryCookie]
      ? existingCountryCookie
      : SUPPORTED_COUNTRIES[countryHeader]
      ? countryHeader
      : DEFAULT_COUNTRY;

  const resolvedCurrency =
    existingCurrencyCookie || SUPPORTED_COUNTRIES[resolvedCountry]?.defaultCurrency || DEFAULT_CURRENCY;

  if (!existingCountryCookie) {
    response.cookies.set('store_country', resolvedCountry, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
  }

  if (!existingCurrencyCookie) {
    response.cookies.set('store_currency', resolvedCurrency, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
  }

  response.headers.set('x-store-country', resolvedCountry);
  response.headers.set('x-store-currency', resolvedCurrency);

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif)$).*)',
  ],
};
