-- ============================================================================
-- Migration: 20261202150000_initial_ecommerce_schema.sql
-- Purpose: Initial PostgreSQL schema, constraints, indexes, triggers, and RLS
--          for the Luxury International Women's Fashion E-Commerce Platform.
-- Reconciled against: DATABASE_SCHEMA.md, types/database.types.ts,
--                     app/api/v1/*, and lib/data/catalog.ts
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extensions
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 2. Custom Enums (Idempotent creation)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'product_status') THEN
    CREATE TYPE public.product_status AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_channel') THEN
    CREATE TYPE public.order_channel AS ENUM ('WEBSITE', 'WHATSAPP');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE public.order_status AS ENUM (
      'PENDING_PAYMENT',
      'CONFIRMED',
      'IN_PRODUCTION',
      'PACKAGED',
      'SHIPPED',
      'DELIVERED',
      'CANCELLED',
      'REFUNDED'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE public.payment_status AS ENUM (
      'UNPAID',
      'AUTHORIZED',
      'PAID',
      'FAILED',
      'REFUNDED'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'discount_type') THEN
    CREATE TYPE public.discount_type AS ENUM (
      'PERCENTAGE',
      'FIXED_AMOUNT',
      'FREE_SHIPPING'
    );
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. Utility Trigger Function for updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Product Catalog & Category Taxonomy Tables
-- ----------------------------------------------------------------------------

-- Table: categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  description TEXT,
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  display_order INT NOT NULL DEFAULT 0,
  banner_image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_active_order
  ON public.categories(is_active, display_order);

-- Table: products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(280) NOT NULL UNIQUE,
  short_description TEXT,
  description TEXT NOT NULL,
  base_price_usd NUMERIC(10, 2) NOT NULL CHECK (base_price_usd >= 0),
  compare_at_price_usd NUMERIC(10, 2) CHECK (compare_at_price_usd IS NULL OR compare_at_price_usd >= base_price_usd),
  primary_material VARCHAR(150),
  hardware_finish VARCHAR(100),
  country_of_origin VARCHAR(100),
  care_instructions TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status public.product_status NOT NULL DEFAULT 'DRAFT',
  meta_title VARCHAR(255),
  meta_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_featured_active
  ON public.products(is_featured, created_at DESC)
  WHERE status = 'ACTIVE';

-- Table: category_attributes (1-to-1 Technical Specifications per Product)
CREATE TABLE IF NOT EXISTS public.category_attributes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  -- Handbag Attributes
  dimension_length_cm NUMERIC(6, 2),
  dimension_width_cm NUMERIC(6, 2),
  dimension_height_cm NUMERIC(6, 2),
  strap_drop_cm NUMERIC(6, 2),
  handle_drop_cm NUMERIC(6, 2),
  closure_type VARCHAR(80),
  compartments_count INT,
  -- Shoe & Sandal Attributes
  heel_height_mm INT,
  toe_style VARCHAR(80),
  insole_material VARCHAR(120),
  sole_construction VARCHAR(120),
  -- Flexible JSONB for future bespoke attributes
  extra_attributes JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Table: product_variants (SKU & Inventory Matrix)
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku VARCHAR(100) NOT NULL UNIQUE,
  barcode VARCHAR(100),
  color_name VARCHAR(80) NOT NULL,
  color_hex VARCHAR(20) NOT NULL,
  size_value VARCHAR(40) NOT NULL,
  size_system VARCHAR(20) NOT NULL DEFAULT 'EU',
  stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  low_stock_threshold INT NOT NULL DEFAULT 3 CHECK (low_stock_threshold >= 0),
  price_override_usd NUMERIC(10, 2) CHECK (price_override_usd IS NULL OR price_override_usd >= 0),
  weight_grams INT NOT NULL DEFAULT 800 CHECK (weight_grams >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_product_color_size UNIQUE (product_id, color_name, size_value)
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_sku ON public.product_variants(sku);

-- Table: product_images
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  image_url TEXT NOT NULL,
  alt_text VARCHAR(255) NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_images_product ON public.product_images(product_id);

-- ----------------------------------------------------------------------------
-- 5. International Currencies & Shipping Setup
-- ----------------------------------------------------------------------------

-- Table: currency_rates
CREATE TABLE IF NOT EXISTS public.currency_rates (
  currency_code VARCHAR(3) PRIMARY KEY,
  currency_name VARCHAR(50) NOT NULL,
  symbol VARCHAR(10) NOT NULL,
  exchange_rate_to_usd NUMERIC(12, 6) NOT NULL CHECK (exchange_rate_to_usd > 0),
  safety_buffer_pct NUMERIC(4, 2) NOT NULL DEFAULT 2.00,
  decimal_places INT NOT NULL DEFAULT 2,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: shipping_zones
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code VARCHAR(2) NOT NULL UNIQUE,
  country_name VARCHAR(100) NOT NULL,
  currency_code VARCHAR(3) NOT NULL REFERENCES public.currency_rates(currency_code),
  express_flat_rate_usd NUMERIC(10, 2) NOT NULL CHECK (express_flat_rate_usd >= 0),
  free_shipping_threshold_usd NUMERIC(10, 2) CHECK (free_shipping_threshold_usd IS NULL OR free_shipping_threshold_usd >= 0),
  estimated_transit_days_min INT NOT NULL CHECK (estimated_transit_days_min >= 0),
  estimated_transit_days_max INT NOT NULL CHECK (estimated_transit_days_max >= estimated_transit_days_min),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. Customer Accounts & Addresses
-- ----------------------------------------------------------------------------

-- Table: customers
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  phone VARCHAR(50),
  whatsapp_number VARCHAR(50),
  country_code VARCHAR(2) NOT NULL DEFAULT 'US',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: customer_addresses
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255),
  city VARCHAR(100) NOT NULL,
  state_province VARCHAR(100) NOT NULL,
  postal_code VARCHAR(30) NOT NULL,
  country_code VARCHAR(2) NOT NULL,
  phone VARCHAR(50),
  is_default_shipping BOOLEAN NOT NULL DEFAULT FALSE,
  is_default_billing BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_addresses_customer ON public.customer_addresses(customer_id);

-- ----------------------------------------------------------------------------
-- 7. Orders, Order Items & WhatsApp Telemetry
-- ----------------------------------------------------------------------------

-- Table: orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(50) NOT NULL UNIQUE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  guest_email VARCHAR(255),
  guest_phone VARCHAR(50),
  order_channel public.order_channel NOT NULL DEFAULT 'WEBSITE',
  status public.order_status NOT NULL DEFAULT 'PENDING_PAYMENT',
  payment_status public.payment_status NOT NULL DEFAULT 'UNPAID',
  currency_code VARCHAR(3) NOT NULL,
  subtotal_amount NUMERIC(10, 2) NOT NULL CHECK (subtotal_amount >= 0),
  shipping_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (shipping_amount >= 0),
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  base_total_usd NUMERIC(10, 2) NOT NULL CHECK (base_total_usd >= 0),
  payment_gateway_name VARCHAR(80),
  payment_transaction_id VARCHAR(255),
  shipping_address JSONB NOT NULL,
  billing_address JSONB,
  carrier_name VARCHAR(100),
  tracking_number VARCHAR(150),
  tracking_url TEXT,
  customer_notes TEXT,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_channel ON public.orders(order_channel);

-- Table: order_items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  product_title VARCHAR(255) NOT NULL,
  variant_sku VARCHAR(100) NOT NULL,
  color_name VARCHAR(80) NOT NULL,
  size_value VARCHAR(40) NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INT NOT NULL CHECK (quantity > 0),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- Table: whatsapp_order_intents
CREATE TABLE IF NOT EXISTS public.whatsapp_order_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  country_code VARCHAR(2),
  currency_code VARCHAR(3) NOT NULL,
  price_at_click NUMERIC(10, 2) NOT NULL CHECK (price_at_click >= 0),
  generated_message TEXT NOT NULL,
  converted_to_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  is_contacted_by_sales BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_intents_product ON public.whatsapp_order_intents(product_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_intents_created ON public.whatsapp_order_intents(created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. Cart & Wishlist Storage
-- ----------------------------------------------------------------------------

-- Table: carts
-- Design decision: One persistent active cart per owner (customer_id or guest_session_id).
-- Partial unique indexes enforce single-cart-per-owner without adding a status column.
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  guest_session_id VARCHAR(150),
  currency_code VARCHAR(3) NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_carts_owner CHECK (
    (customer_id IS NOT NULL OR guest_session_id IS NOT NULL)
    AND (guest_session_id IS NULL OR char_length(trim(guest_session_id)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_carts_customer ON public.carts(customer_id);
CREATE INDEX IF NOT EXISTS idx_carts_guest_session ON public.carts(guest_session_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_customer
  ON public.carts(customer_id)
  WHERE customer_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_guest_session
  ON public.carts(guest_session_id)
  WHERE guest_session_id IS NOT NULL;

-- Table: cart_items
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_cart_variant UNIQUE (cart_id, variant_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON public.cart_items(cart_id);

-- Table: wishlists
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  guest_session_id VARCHAR(150),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_wishlists_owner CHECK (
    (customer_id IS NOT NULL OR guest_session_id IS NOT NULL)
    AND (guest_session_id IS NULL OR char_length(trim(guest_session_id)) > 0)
  ),
  CONSTRAINT uq_customer_wishlist UNIQUE (customer_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlists_customer ON public.wishlists(customer_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_wishlists_guest_product
  ON public.wishlists(guest_session_id, product_id)
  WHERE guest_session_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 9. Updated-At Triggers
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_carts_updated_at ON public.carts;
CREATE TRIGGER trg_carts_updated_at
  BEFORE UPDATE ON public.carts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.currency_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_order_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

-- 10.1 Public Read Policies for Storefront Catalog
DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories" ON public.categories
  FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active products" ON public.products;
CREATE POLICY "Public read active products" ON public.products
  FOR SELECT USING (
    status = 'ACTIVE'
    AND EXISTS (
      SELECT 1 FROM public.categories c
      WHERE c.id = category_id AND c.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "Public read attributes of active products" ON public.category_attributes;
CREATE POLICY "Public read attributes of active products" ON public.category_attributes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.categories c ON c.id = p.category_id
      WHERE p.id = product_id
        AND p.status = 'ACTIVE'
        AND c.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "Public read available variants of active products" ON public.product_variants;
CREATE POLICY "Public read available variants of active products" ON public.product_variants
  FOR SELECT USING (
    is_available = TRUE
    AND EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.categories c ON c.id = p.category_id
      WHERE p.id = product_id
        AND p.status = 'ACTIVE'
        AND c.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "Public read images of active products" ON public.product_images;
CREATE POLICY "Public read images of active products" ON public.product_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.categories c ON c.id = p.category_id
      WHERE p.id = product_id
        AND p.status = 'ACTIVE'
        AND c.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "Public read active currency rates" ON public.currency_rates;
CREATE POLICY "Public read active currency rates" ON public.currency_rates
  FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active shipping zones" ON public.shipping_zones;
CREATE POLICY "Public read active shipping zones" ON public.shipping_zones
  FOR SELECT USING (is_active = TRUE);

-- 10.2 Customer Isolation Policies
-- Note: Admin role policies are intentionally omitted until admin auth is implemented;
-- privileged admin operations use the server-only service_role client.
DROP POLICY IF EXISTS "Customers view own profile" ON public.customers;
CREATE POLICY "Customers view own profile" ON public.customers
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Customers insert own profile" ON public.customers;
CREATE POLICY "Customers insert own profile" ON public.customers
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Customers update own profile" ON public.customers;
CREATE POLICY "Customers update own profile" ON public.customers
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Customers manage own addresses" ON public.customer_addresses;
CREATE POLICY "Customers manage own addresses" ON public.customer_addresses
  FOR ALL USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Customers view own orders" ON public.orders;
CREATE POLICY "Customers view own orders" ON public.orders
  FOR SELECT USING (customer_id = auth.uid());

DROP POLICY IF EXISTS "Customers view own order items" ON public.order_items;
CREATE POLICY "Customers view own order items" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.customer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Customers manage own carts" ON public.carts;
CREATE POLICY "Customers manage own carts" ON public.carts
  FOR ALL USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Customers manage own cart items" ON public.cart_items;
CREATE POLICY "Customers manage own cart items" ON public.cart_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_id AND c.customer_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_id AND c.customer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Customers manage own wishlists" ON public.wishlists;
CREATE POLICY "Customers manage own wishlists" ON public.wishlists
  FOR ALL USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

-- 10.3 WhatsApp Order Intent Access Control (Server-Side Only)
-- Direct public/authenticated PostgREST inserts are disabled to prevent spoofed
-- price_at_click, currency_code, IP/user-agent, and unbounded spam.
-- Intent logging must route through a validated server-side API using service_role.
DROP POLICY IF EXISTS "Allow public insert to whatsapp intents" ON public.whatsapp_order_intents;

-- ----------------------------------------------------------------------------
-- 11. Explicit Table Privileges (Least Privilege for anon & authenticated)
-- Preserves service_role privileges for trusted server-side APIs and admin tasks.
-- ----------------------------------------------------------------------------

-- Revoke default public-schema table privileges from anon and authenticated
REVOKE ALL ON TABLE
  public.categories,
  public.products,
  public.category_attributes,
  public.product_variants,
  public.product_images,
  public.currency_rates,
  public.shipping_zones,
  public.customers,
  public.customer_addresses,
  public.orders,
  public.order_items,
  public.whatsapp_order_intents,
  public.carts,
  public.cart_items,
  public.wishlists
FROM anon, authenticated;

-- 11.1 Public Catalog & Reference Tables (SELECT only; further gated by RLS)
GRANT SELECT ON TABLE
  public.categories,
  public.products,
  public.category_attributes,
  public.product_variants,
  public.product_images,
  public.currency_rates,
  public.shipping_zones
TO anon, authenticated;

-- 11.2 Customer Profile & Addresses (Authenticated self-service matching RLS)
GRANT SELECT, INSERT, UPDATE ON TABLE public.customers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_addresses TO authenticated;

-- 11.3 Orders & Order Items (Authenticated read-only matching RLS; writes via service_role)
GRANT SELECT ON TABLE public.orders, public.order_items TO authenticated;

-- 11.4 Carts & Wishlists (Authenticated self-service; anon guest writes via server API)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.carts,
  public.cart_items,
  public.wishlists
TO authenticated;

-- 11.5 WhatsApp Order Intents (No anon/authenticated privileges; service_role only)

-- ----------------------------------------------------------------------------
-- 12. Initial Reference Seed Data (Currencies & Shipping Zones)
-- CAUTION: Placeholder exchange rates and shipping flat rates from DATABASE_SCHEMA.md.
-- USD remains active as the base ledger currency; GBP, AED, CAD and all shipping
-- zones are seeded inactive (is_active = FALSE) until live rates and carrier fees
-- are confirmed. Uses ON CONFLICT DO NOTHING so real records are never overwritten.
-- ----------------------------------------------------------------------------
INSERT INTO public.currency_rates (
  currency_code, currency_name, symbol, exchange_rate_to_usd, safety_buffer_pct, decimal_places, is_active
)
VALUES
  ('USD', 'US Dollar', '$', 1.000000, 0.00, 2, TRUE),
  ('GBP', 'British Pound', '£', 0.785000, 2.00, 2, FALSE),
  ('AED', 'UAE Dirham', 'AED', 3.672500, 1.50, 2, FALSE),
  ('CAD', 'Canadian Dollar', 'CA$', 1.395000, 2.00, 2, FALSE)
ON CONFLICT (currency_code) DO NOTHING;

INSERT INTO public.shipping_zones (
  country_code, country_name, currency_code, express_flat_rate_usd,
  free_shipping_threshold_usd, estimated_transit_days_min, estimated_transit_days_max, is_active
)
VALUES
  ('US', 'United States', 'USD', 35.00, 350.00, 3, 5, FALSE),
  ('GB', 'United Kingdom', 'GBP', 30.00, 300.00, 4, 6, FALSE),
  ('AE', 'United Arab Emirates', 'AED', 25.00, 250.00, 2, 4, FALSE),
  ('CA', 'Canada', 'CAD', 35.00, 350.00, 4, 6, FALSE)
ON CONFLICT (country_code) DO NOTHING;
