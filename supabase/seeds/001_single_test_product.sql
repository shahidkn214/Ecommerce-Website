-- =============================================================================
-- Maison Élan — Single Temporary Test Product Seed Script
-- File: supabase/seeds/001_single_test_product.sql
-- Purpose: Inserts exactly ONE temporary test product ("Maison Élan Test Tote")
--          with 1 variant (SKU: ME-TEST-001, Stock: 5) and 1 primary image
--          so storefront, cart, and checkout workflows can be tested before
--          the Admin Dashboard is built.
-- Safety:  Idempotent (safe against duplicate runs). Non-destructive.
-- =============================================================================

DO $$
DECLARE
  v_category_id UUID;
  v_product_id  UUID;
  v_variant_id  UUID;
BEGIN
  -- 1. Ensure the "Handbags" category exists and retrieve its UUID
  INSERT INTO public.categories (name, slug, description, display_order, is_active)
  VALUES (
    'Handbags',
    'handbags',
    'Architectural silhouettes, structured leather, and clean hardware.',
    1,
    TRUE
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_category_id
  FROM public.categories
  WHERE slug = 'handbags'
  LIMIT 1;

  -- 2. Insert the single test product (idempotent via UNIQUE slug)
  INSERT INTO public.products (
    category_id,
    title,
    slug,
    short_description,
    description,
    base_price_usd,
    compare_at_price_usd,
    primary_material,
    hardware_finish,
    country_of_origin,
    care_instructions,
    is_featured,
    status,
    meta_title,
    meta_description
  )
  VALUES (
    v_category_id,
    'Maison Élan Test Tote',
    'maison-elan-test-tote',
    'Temporary test product for storefront, cart, and checkout verification.',
    '[TEST PRODUCT — TEMPORARY] Temporary test product for verifying the storefront, cart, and checkout.',
    120.00,
    150.00,
    'Test Leather',
    'Brushed Gold',
    'Italy',
    'Test item only — remove before production launch.',
    TRUE,
    'ACTIVE',
    'Maison Élan Test Tote | Temporary Test Product',
    'Temporary test product for verifying the storefront, cart, and checkout.'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_product_id
  FROM public.products
  WHERE slug = 'maison-elan-test-tote'
  LIMIT 1;

  -- 3. Insert the single required variant (idempotent via UNIQUE sku)
  INSERT INTO public.product_variants (
    product_id,
    sku,
    color_name,
    color_hex,
    size_value,
    size_system,
    stock_quantity,
    low_stock_threshold,
    weight_grams,
    is_available
  )
  VALUES (
    v_product_id,
    'ME-TEST-001',
    'Noir Black',
    '#171717',
    'One Size',
    'ONE_SIZE',
    5,
    2,
    800,
    TRUE
  )
  ON CONFLICT (sku) DO NOTHING;

  SELECT id INTO v_variant_id
  FROM public.product_variants
  WHERE sku = 'ME-TEST-001'
  LIMIT 1;

  -- 4. Insert the single primary product image if not already present
  INSERT INTO public.product_images (
    product_id,
    variant_id,
    image_url,
    alt_text,
    display_order,
    is_primary
  )
  SELECT
    v_product_id,
    v_variant_id,
    '/images/products/sofia-tote-primary.jpg',
    'Maison Élan Test Tote — Temporary Test Product',
    0,
    TRUE
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.product_images
    WHERE product_id = v_product_id
      AND image_url = '/images/products/sofia-tote-primary.jpg'
  );
END $$;
