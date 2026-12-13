import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';

/**
 * Privileged Admin Client
 * CAUTION: Bypasses Row Level Security (RLS).
 * Protected by 'server-only': Build will fail if imported into any Client Component.
 * Only use in secure server-side route handlers, webhooks, and background jobs.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL in server environment.');
  }

  if (!serviceRoleKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY in server environment.');
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
