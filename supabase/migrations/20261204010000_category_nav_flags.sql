-- =============================================================================
-- Maison Élan — Additive Migration: Category Header & Footer Placement Flags
-- File: supabase/migrations/20261204010000_category_nav_flags.sql
-- Purpose:
--   Adds show_in_header and show_in_footer boolean flags to public.categories
--   so admins can control whether each category appears in the Header, Footer,
--   both, or neither.
-- Safety:
--   Additive only. Non-destructive. Idempotent.
-- =============================================================================

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS show_in_header BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS show_in_footer BOOLEAN NOT NULL DEFAULT FALSE;
