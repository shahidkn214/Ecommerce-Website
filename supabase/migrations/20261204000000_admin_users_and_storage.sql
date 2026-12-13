-- =============================================================================
-- Maison Élan — Phase 7 Additive Admin Users & Storage Migration
-- File: supabase/migrations/20261204000000_admin_users_and_storage.sql
-- Purpose:
--   1. Creates public.admin_users allowlist table for authorized administrators.
--   2. Configures Row Level Security (RLS) & least-privilege grants.
--   3. Creates the public-read "product-images" Supabase Storage bucket and
--      strict Storage policies (public read; writes via service_role only).
-- Safety:
--   - Additive only. Does NOT modify or drop any existing Phase 1-6 tables.
--   - Idempotent (uses IF NOT EXISTS / ON CONFLICT DO NOTHING).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Admin Users Allowlist Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(150),
  role VARCHAR(40) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_users_email ON public.admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_active ON public.admin_users(is_active) WHERE is_active = TRUE;

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS: only an authenticated admin can read their own active allowlist row;
-- all writes are restricted strictly to server-side service_role.
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view own allowlist record" ON public.admin_users;
CREATE POLICY "Admins can view own allowlist record" ON public.admin_users
  FOR SELECT
  USING (
    auth.uid() = id
    AND is_active = TRUE
    AND COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

REVOKE ALL ON TABLE public.admin_users FROM anon, authenticated;
GRANT SELECT ON TABLE public.admin_users TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Supabase Storage Bucket: product-images (Public Read, Admin Write Only)
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  TRUE,
  5242880, -- 5 MB max per image
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for storefront product imagery
DROP POLICY IF EXISTS "Public read access for product-images" ON storage.objects;
CREATE POLICY "Public read access for product-images" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'product-images');

-- Explicitly deny anon/authenticated direct uploads, updates, and deletes to product-images
-- using AS RESTRICTIVE policies (AND-ed with all permissive policies).
-- All uploads/deletes must pass server-side requireAdminApi() and use service_role.
DROP POLICY IF EXISTS "Deny direct user uploads to product-images" ON storage.objects;
CREATE POLICY "Deny direct user uploads to product-images" ON storage.objects
  AS RESTRICTIVE
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id <> 'product-images');

DROP POLICY IF EXISTS "Deny direct user updates to product-images" ON storage.objects;
CREATE POLICY "Deny direct user updates to product-images" ON storage.objects
  AS RESTRICTIVE
  FOR UPDATE
  TO anon, authenticated
  USING (bucket_id <> 'product-images')
  WITH CHECK (bucket_id <> 'product-images');

DROP POLICY IF EXISTS "Deny direct user deletes to product-images" ON storage.objects;
CREATE POLICY "Deny direct user deletes to product-images" ON storage.objects
  AS RESTRICTIVE
  FOR DELETE
  TO anon, authenticated
  USING (bucket_id <> 'product-images');
