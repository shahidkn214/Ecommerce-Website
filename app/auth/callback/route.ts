import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

function getSafeRedirectPath(rawNext: string | null): string {
  if (!rawNext) return '/account';
  // Prevent open redirects: must be a relative path starting with '/' and not '//'
  if (rawNext.startsWith('/') && !rawNext.startsWith('//')) {
    return rawNext;
  }
  return '/account';
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextPath = getSafeRedirectPath(searchParams.get('next'));

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
  }

  // Ensure customer profile row exists for authenticated user (RLS: auth.uid() = id)
  const user = data.user;
  if (user.email) {
    await (supabase
      .from('customers') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string; ignoreDuplicates: boolean }
        ) => Promise<unknown>;
      })
      .upsert(
        {
          id: user.id,
          email: user.email,
          first_name: (user.user_metadata?.first_name as string) || null,
          last_name: (user.user_metadata?.last_name as string) || null,
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );
  }

  return NextResponse.redirect(`${origin}${nextPath}`);
}
