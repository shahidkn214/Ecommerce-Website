# Database Schema & Data Architecture (DATABASE_SCHEMA.md)
# PostgreSQL Schema & Supabase Configuration for Luxury E-Commerce

> **Document Version:** 1.0.0  
> **Target Database Engine:** PostgreSQL 15+ (Hosted via Supabase)  
> **Primary Currency Ledger:** USD (Values stored in cents / numeric precision)  
> **Related Documents:** [TRD.md](file:///d:/Website%20ecom/TRD.md) | [PRD.md](file:///d:/Website%20ecom/PRD.md) | [API_DOCUMENTATION.md](file:///d:/Website%20ecom/API_DOCUMENTATION.md)

---

## 1. Relational Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : contains
    PRODUCTS ||--|{ PRODUCT_VARIANTS : has
    PRODUCTS ||--o{ PRODUCT_IMAGES : displays
    PRODUCTS ||--o| CATEGORY_ATTRIBUTES : specifies
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : ordered_as
    PRODUCT_VARIANTS ||--o{ CART_ITEMS : carted_as
    PRODUCT_VARIANTS ||--o{ WHATSAPP_ORDER_INTENTS : targeted_by
    CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : manages
    CUSTOMERS ||--o{ ORDERS : places
    CUSTOMERS ||--o{ WISHLISTS : saves
    ORDERS ||--|{ ORDER_ITEMS : includes
    CARTS ||--|{ CART_ITEMS : holds
    SHIPPING_ZONES ||--o{ SHIPPING_RATES : defines
```

---

## 2. Core PostgreSQL DDL & Table Specifications

### 2.1 Extension & Enum Setup
```sql
-- Enable necessary PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom Enums
CREATE TYPE product_status AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');
CREATE TYPE order_channel AS ENUM ('WEBSITE', 'WHATSAPP');
CREATE TYPE order_status AS ENUM (
  'PENDING_PAYMENT',
  'CONFIRMED',
  'IN_PRODUCTION',
  'PACKAGED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED'
);
CREATE TYPE payment_status AS ENUM ('UNPAID', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED');
CREATE TYPE discount_type AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING');
```

---

### 2.2 Product Catalog & Category Taxonomy Tables

#### Table: `categories`
```sql
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  description TEXT,
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  display_order INT DEFAULT 0,
  banner_image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed Initial Core Categories
-- 1. Handbags (Totes, Crossbody, Shoulder Bags, Clutches)
-- 2. Shoes (Stilettos, Pumps, Loafers, Mules)
-- 3. Sandals (Slide Sandals, Strappy Evening Sandals, Espadrilles)
```

#### Table: `products`
```sql
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(280) NOT NULL UNIQUE,
  short_description TEXT,
  description TEXT NOT NULL,
  base_price_usd NUMERIC(10, 2) NOT NULL CHECK (base_price_usd >= 0),
  compare_at_price_usd NUMERIC(10, 2) CHECK (compare_at_price_usd >= base_price_usd),
  primary_material VARCHAR(150), -- e.g., 'Full-grain Italian Calfskin'
  hardware_finish VARCHAR(100),  -- e.g., '18k Polished Gold Plating'
  country_of_origin VARCHAR(100) DEFAULT 'Italy',
  care_instructions TEXT,
  is_featured BOOLEAN DEFAULT FALSE,
  status product_status DEFAULT 'DRAFT',
  meta_title VARCHAR(255),
  meta_description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_products_category ON public.products(category_id);
CREATE INDEX idx_products_status ON public.products(status);
CREATE INDEX idx_products_slug ON public.products(slug);
```

#### Table: `category_attributes` (Category-Specific Technical Specifications)
```sql
CREATE TABLE public.category_attributes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  -- Handbag Attributes
  dimension_length_cm NUMERIC(6, 2),
  dimension_width_cm NUMERIC(6, 2),
  dimension_height_cm NUMERIC(6, 2),
  strap_drop_cm NUMERIC(6, 2),
  handle_drop_cm NUMERIC(6, 2),
  closure_type VARCHAR(80), -- e.g., 'Magnetic Flap', 'Two-way Zipper'
  compartments_count INT,
  -- Shoe & Sandal Attributes
  heel_height_mm INT, -- e.g., 85 (85mm)
  toe_style VARCHAR(80), -- 'Pointed', 'Almond', 'Square', 'Open-toe'
  insole_material VARCHAR(120),
  sole_construction VARCHAR(120), -- 'Blake-stitched Leather', 'Rubber injected'
  -- Flexible JSONB for future bespoke attributes
  extra_attributes JSONB DEFAULT '{}'::jsonb
);
```

#### Table: `product_variants` (SKU & Inventory Matrix)
```sql
CREATE TABLE public.product_variants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku VARCHAR(100) NOT NULL UNIQUE,
  barcode VARCHAR(100),
  color_name VARCHAR(80) NOT NULL, -- e.g., 'Noir Black', 'Warm Cognac'
  color_hex VARCHAR(20) NOT NULL,  -- e.g., '#0A0A0A', '#8B4513'
  size_value VARCHAR(40) NOT NULL, -- e.g., '38 EU', '7.5 US', 'One Size'
  size_system VARCHAR(20) DEFAULT 'EU', -- 'EU', 'US', 'UK'
  stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  low_stock_threshold INT DEFAULT 3,
  price_override_usd NUMERIC(10, 2) CHECK (price_override_usd >= 0),
  weight_grams INT DEFAULT 800,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_product_color_size UNIQUE (product_id, color_name, size_value)
);

CREATE INDEX idx_variants_product ON public.product_variants(product_id);
CREATE INDEX idx_variants_sku ON public.product_variants(sku);
```

#### Table: `product_images`
```sql
CREATE TABLE public.product_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  image_url TEXT NOT NULL,
  alt_text VARCHAR(255) NOT NULL,
  display_order INT DEFAULT 0,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_images_product ON public.product_images(product_id);
```

---

### 2.3 International Currencies & Shipping Setup

#### Table: `currency_rates`
```sql
CREATE TABLE public.currency_rates (
  currency_code VARCHAR(3) PRIMARY KEY, -- 'USD', 'GBP', 'AED', 'CAD'
  currency_name VARCHAR(50) NOT NULL,
  symbol VARCHAR(10) NOT NULL,
  exchange_rate_to_usd NUMERIC(12, 6) NOT NULL CHECK (exchange_rate_to_usd > 0),
  safety_buffer_pct NUMERIC(4, 2) DEFAULT 2.00, -- 2% volatility buffer
  decimal_places INT DEFAULT 2,
  is_active BOOLEAN DEFAULT TRUE,
  last_updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed Base Currencies
INSERT INTO public.currency_rates (currency_code, currency_name, symbol, exchange_rate_to_usd, safety_buffer_pct, decimal_places)
VALUES
  ('USD', 'US Dollar', '$', 1.000000, 0.00, 2),
  ('GBP', 'British Pound', '£', 0.785000, 2.00, 2),
  ('AED', 'UAE Dirham', 'AED', 3.672500, 1.50, 2),
  ('CAD', 'Canadian Dollar', 'CA$', 1.395000, 2.00, 2)
ON CONFLICT (currency_code) DO NOTHING;
```

#### Table: `shipping_zones` & `shipping_rates`
```sql
CREATE TABLE public.shipping_zones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  country_code VARCHAR(2) NOT NULL UNIQUE, -- 'US', 'GB', 'AE', 'CA'
  country_name VARCHAR(100) NOT NULL,
  currency_code VARCHAR(3) NOT NULL REFERENCES public.currency_rates(currency_code),
  express_flat_rate_usd NUMERIC(10, 2) NOT NULL,
  free_shipping_threshold_usd NUMERIC(10, 2),
  estimated_transit_days_min INT NOT NULL,
  estimated_transit_days_max INT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.shipping_zones (country_code, country_name, currency_code, express_flat_rate_usd, free_shipping_threshold_usd, estimated_transit_days_min, estimated_transit_days_max)
VALUES
  ('US', 'United States', 'USD', 35.00, 350.00, 3, 5),
  ('GB', 'United Kingdom', 'GBP', 30.00, 300.00, 4, 6),
  ('AE', 'United Arab Emirates', 'AED', 25.00, 250.00, 2, 4),
  ('CA', 'Canada', 'CAD', 35.00, 350.00, 4, 6)
ON CONFLICT (country_code) DO NOTHING;
```

---

### 2.4 Customer Accounts & Addresses

#### Table: `customers`
```sql
CREATE TABLE public.customers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  phone VARCHAR(50),
  whatsapp_number VARCHAR(50),
  country_code VARCHAR(2) DEFAULT 'US',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Table: `customer_addresses`
```sql
CREATE TABLE public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255),
  city VARCHAR(100) NOT NULL,
  state_province VARCHAR(100) NOT NULL,
  postal_code VARCHAR(30) NOT NULL,
  country_code VARCHAR(2) NOT NULL,
  phone VARCHAR(50),
  is_default_shipping BOOLEAN DEFAULT FALSE,
  is_default_billing BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_addresses_customer ON public.customer_addresses(customer_id);
```

---

### 2.5 Orders, Order Items & WhatsApp Telemetry

#### Table: `orders`
```sql
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number VARCHAR(50) NOT NULL UNIQUE, -- e.g., 'ORD-2027-10492'
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  guest_email VARCHAR(255),
  guest_phone VARCHAR(50),
  order_channel order_channel NOT NULL DEFAULT 'WEBSITE',
  status order_status NOT NULL DEFAULT 'PENDING_PAYMENT',
  payment_status payment_status NOT NULL DEFAULT 'UNPAID',
  -- Financials in Active Display Currency
  currency_code VARCHAR(3) NOT NULL,
  subtotal_amount NUMERIC(10, 2) NOT NULL,
  shipping_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(10, 2) NOT NULL,
  -- Normalized Financials in Base USD (for accounting & analytics)
  base_total_usd NUMERIC(10, 2) NOT NULL,
  -- Payment & Carrier Metadata
  payment_gateway_name VARCHAR(80), -- 'LemonSqueezy', 'Stripe', 'ManualWhatsApp'
  payment_transaction_id VARCHAR(255),
  shipping_address JSONB NOT NULL,
  billing_address JSONB,
  carrier_name VARCHAR(100), -- 'DHL Express', 'Aramex', 'FedEx'
  tracking_number VARCHAR(150),
  tracking_url TEXT,
  customer_notes TEXT,
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_orders_customer ON public.orders(customer_id);
CREATE INDEX idx_orders_number ON public.orders(order_number);
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_channel ON public.orders(order_channel);
```

#### Table: `order_items`
```sql
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  product_title VARCHAR(255) NOT NULL,
  variant_sku VARCHAR(100) NOT NULL,
  color_name VARCHAR(80) NOT NULL,
  size_value VARCHAR(40) NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  total_price NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_order_items_order ON public.order_items(order_id);
```

#### Table: `whatsapp_order_intents` (Concierge Conversion Tracking)
```sql
CREATE TABLE public.whatsapp_order_intents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  country_code VARCHAR(2),
  currency_code VARCHAR(3) NOT NULL,
  price_at_click NUMERIC(10, 2) NOT NULL,
  generated_message TEXT NOT NULL,
  converted_to_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  is_contacted_by_sales BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_whatsapp_intents_product ON public.whatsapp_order_intents(product_id);
CREATE INDEX idx_whatsapp_intents_created ON public.whatsapp_order_intents(created_at DESC);
```

---

### 2.6 Cart & Wishlist Storage

#### Table: `carts` & `cart_items`
```sql
CREATE TABLE public.carts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  guest_session_id VARCHAR(150),
  currency_code VARCHAR(3) DEFAULT 'USD',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.cart_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_cart_variant UNIQUE (cart_id, variant_id)
);
```

#### Table: `wishlists`
```sql
CREATE TABLE public.wishlists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  guest_session_id VARCHAR(150),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_customer_wishlist UNIQUE (customer_id, product_id)
);
```

---

## 3. Row Level Security (RLS) Policy Blueprint

Every table has RLS explicitly enabled:
```sql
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

-- 1. Public Read Policies for Catalog
CREATE POLICY "Public read active categories" ON public.categories
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Public read active products" ON public.products
  FOR SELECT USING (status = 'ACTIVE');

CREATE POLICY "Public read attributes" ON public.category_attributes
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'ACTIVE'));

CREATE POLICY "Public read available variants" ON public.product_variants
  FOR SELECT USING (is_available = TRUE);

CREATE POLICY "Public read images" ON public.product_images
  FOR SELECT USING (TRUE);

CREATE POLICY "Public read currency rates" ON public.currency_rates
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Public read shipping zones" ON public.shipping_zones
  FOR SELECT USING (is_active = TRUE);

-- 2. Customer Isolation Policies
CREATE POLICY "Customers view own profile" ON public.customers
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Customers update own profile" ON public.customers
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Customers manage own addresses" ON public.customer_addresses
  FOR ALL USING (customer_id = auth.uid());

CREATE POLICY "Customers view own orders" ON public.orders
  FOR SELECT USING (customer_id = auth.uid());

CREATE POLICY "Customers view own order items" ON public.order_items
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()));

-- 3. Anonymous WhatsApp Intent Creation
CREATE POLICY "Allow public insert to whatsapp intents" ON public.whatsapp_order_intents
  FOR INSERT WITH CHECK (TRUE);

-- 4. Service Role / Admin Bypass
-- Supabase service_role keys automatically bypass RLS for server-side route handlers and admin tasks.
```
