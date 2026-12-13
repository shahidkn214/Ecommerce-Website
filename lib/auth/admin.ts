import 'server-only';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export interface AdminSession {
  userId: string;
  email: string;
  fullName: string | null;
  role: 'admin' | 'super_admin';
}

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  is_active: boolean;
}

/**
 * Verifies that the current request belongs to an authenticated, active administrator:
 * 1. Valid Supabase Auth user via supabase.auth.getUser()
 * 2. app_metadata.role === 'admin'
 * 3. Active record in public.admin_users (verified under RLS before using service_role)
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const appRole = user.app_metadata?.role;
  if (appRole !== 'admin') {
    return null;
  }

  const db = supabase as unknown as { from: (table: string) => any };
  const { data: adminRow, error: allowlistError } = (await db
    .from('admin_users')
    .select('id, email, full_name, role, is_active')
    .eq('id', user.id)
    .eq('is_active', true)
    .maybeSingle()) as { data: AdminUserRow | null; error: { message: string } | null };

  if (allowlistError || !adminRow || !adminRow.is_active) {
    return null;
  }

  return {
    userId: adminRow.id,
    email: adminRow.email,
    fullName: adminRow.full_name,
    role: adminRow.role === 'super_admin' ? 'super_admin' : 'admin',
  };
}

/**
 * Guard for Admin API route handlers.
 * Returns either { admin } or a ready NextResponse (401 / 403).
 */
export async function requireAdminApi(): Promise<
  | { ok: true; admin: AdminSession }
  | { ok: false; response: NextResponse }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Admin authentication required.' },
        },
        { status: 401 }
      ),
    };
  }

  if (user.app_metadata?.role !== 'admin') {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: { code: 'FORBIDDEN', message: 'Administrator privileges required.' },
        },
        { status: 403 }
      ),
    };
  }

  const admin = await getAdminSession();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Account is not in the active admin allowlist.',
          },
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, admin };
}
