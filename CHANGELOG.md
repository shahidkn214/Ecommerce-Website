# Project Changelog & Revision History (CHANGELOG.md)

All notable changes to this luxury international women's fashion e-commerce platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.7.5] - 2026-12-12

### Added - Phase 7 (Segment 2, Part 4): Admin Store Settings
- **Database Migration (`supabase/migrations/20261212010000_store_settings.sql`):**
  - Added singleton `public.store_settings` table with admin-only RLS `SELECT` policy and service-role writes.
- **Admin Settings API (`app/api/v1/admin/settings/route.ts`, `lib/validators/adminSchemas.ts`, `lib/email/provider.ts`):**
  - Added `GET` & `PATCH /api/v1/admin/settings` protected by `requireAdminApi()` with Zod validation (`AdminStoreSettingsSchema`).
  - Added read-only `getEmailProviderStatus()` without exposing API keys or secrets.
- **Admin Settings UI & Sidebar (`app/admin/(dashboard)/settings/*`, `components/admin/AdminShell.tsx`):**
  - Added `Settings` (`/admin/settings`) with Store Information, Store & Regional Configuration, Order/Shopping & Shipping visibility, and Transactional Email status.

---

## [1.7.4] - 2026-12-12

### Added - Phase 7 (Segment 2, Part 3): Admin Customers Management
- **Admin Customers API (`app/api/v1/admin/customers/route.ts`, `app/api/v1/admin/customers/[id]/route.ts`, `lib/data/adminDashboard.ts`):**
  - Added read-only admin endpoints protected by `requireAdminApi()` with UUID validation and query parameter sanitization.
  - Aggregates per-customer order counts and total order value (`base_total_usd` excluding cancelled/refunded orders) from `public.customers`, `public.customer_addresses`, and `public.orders`.
- **Admin Customers UI & Sidebar (`app/admin/(dashboard)/customers/*`, `components/admin/AdminShell.tsx`):**
  - Added `Customers` (`/admin/customers`) to the admin sidebar with SSR initial data, KPI summary, search & activity filter, responsive table/cards, and `/admin/customers/[id]` detail view (profile, read-only auth account status, saved addresses, and order history).

---

## [1.7.3] - 2026-12-12

### Added - Phase 7 (Segment 2, Part 2): Admin Inventory Management
- **Database Migration (`supabase/migrations/20261212000000_inventory_management.sql`):**
  - Added additive `public.stock_history` table with admin-only RLS `SELECT` policy and service-role-only writes.
  - Added concurrency-safe PostgreSQL RPCs (`reserve_variant_stock`, `restore_order_stock`, `admin_adjust_variant_stock`) using row-level `FOR UPDATE` locks in deterministic order.
- **Order & Checkout Integration (`app/api/v1/checkout/session/route.ts`, `app/api/v1/admin/orders/[id]/route.ts`, `lib/inventory/stockService.ts`):**
  - Checkout now atomically reserves/decrements variant stock and rolls back unpaid orders if concurrent stock conflicts occur (`409`).
  - Admin order updates now idempotently restore stock when an order transitions to `CANCELLED` or `REFUNDED`.
- **Admin Inventory API & Dashboard (`app/admin/(dashboard)/inventory/page.tsx`, `components/admin/AdminShell.tsx`, `app/api/v1/admin/inventory/*`):**
  - Added `/admin/inventory` with KPI summary, search/status filtering, configurable low-stock threshold alerts, manual stock adjustment modal, and per-variant stock history viewer.

---

## [1.7.2] - 2026-12-05

### Added - Phase 7 (Segment 2, Part 1): Admin Categories Management
- **Admin Categories UI & API Enhancements (`app/admin/(dashboard)/categories/page.tsx`, `app/api/v1/admin/categories/route.ts`, `app/api/v1/admin/categories/[id]/route.ts`, `lib/validators/adminSchemas.ts`):**
  - Added live `product_count` per category in `GET /api/v1/admin/categories` and displayed it on `/admin/categories`.
  - Added `banner_image_url` support (URL or upload via `/api/v1/admin/upload`) and thumbnail preview.
  - Added quick one-click Activate/Deactivate toggle on each category row plus clear success/error feedback states.
  - Added explicit pre-delete product assignment check (`409 CATEGORY_IN_USE`) preventing deletion when products are assigned.

### Verified (2026-12-05)
- `npm run typecheck`, `npm run lint`, and `npm run build` passed cleanly.

---

## [1.7.1] - 2026-12-05

### Added - Order Email Notifications & Admin Overview Order Breakdown
- **Admin Overview Order Statistics (`app/admin/(dashboard)/page.tsx`, `app/api/v1/admin/overview/route.ts`, `app/admin/(dashboard)/orders/page.tsx`):**
  - Added accurate live Supabase `orders` status breakdown on `/admin` and `GET /api/v1/admin/overview`: Total Orders, Pending Orders (`PENDING_PAYMENT`), Processing Orders (`CONFIRMED` / `IN_PRODUCTION`), Shipped Orders (`SHIPPED`), and Delivered Orders (`DELIVERED`), with clickable filter links to `/admin/orders?status=...`.
- **Server-Only Transactional Email System (`lib/email/provider.ts`, `lib/email/templates.ts`, `lib/email/orderNotifications.ts`, `lib/env.ts`, `.env.example`):**
  - Added `sendTransactionalEmail` provider abstraction supporting `disabled` (safe default when no sender domain/provider is configured), `mock` (dev testing), and `resend` (server-only REST API via `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS`).
  - Made brand/sender configurable via `EMAIL_BRAND_NAME` and `EMAIL_FROM_ADDRESS`.
  - Built HTML + plain-text templates for `"Your Order Has Been Received!"` and `"Your Order Has Been Delivered!"` with HTML escaping.
- **Automatic Non-Blocking Email Triggers & Duplicate Guards (`app/api/v1/checkout/session/route.ts`, `app/api/v1/admin/orders/[id]/route.ts`):**
  - Triggered Order Confirmation email only after fresh `orders` + `order_items` persistence using stored recipient email.
  - Triggered Delivery Confirmation email only on status transition into `DELIVERED` (`previousStatus !== 'DELIVERED' && updated.status === 'DELIVERED'`), preventing duplicate notifications.

### Verified (2026-12-05)
- `npm run typecheck`, `npm run lint`, and `npm run build` passed cleanly.
- Verified `disabled` and `mock` email modes, template subjects/content, HTML escaping, and duplicate-send prevention without dispatching any real email.

---

## [1.7.0-segment.1] - 2026-12-04

### Added - Phase 7 (Segment 1): Admin Authorization, Dashboard Shell & Product Management
- **Additive Admin & Storage SQL Migration (`supabase/migrations/20261204000000_admin_users_and_storage.sql`):**
  - Prepared additive migration creating `public.admin_users` allowlist table with strict RLS (`auth.uid() = id`, `is_active = TRUE`, `app_metadata.role = 'admin'`) and least-privilege grants.
  - Prepared public-read `product-images` Supabase Storage bucket (5 MB limit, JPEG/PNG/WebP/AVIF) with direct client upload/update/delete denied via RLS.
- **Admin Auth Architecture (`lib/auth/admin.ts`, `middleware.ts`, `app/admin/login/page.tsx`):**
  - Added server-side `getAdminSession()` and `requireAdminApi()` verifying `supabase.auth.getUser()`, `app_metadata.role === 'admin'`, and active `public.admin_users` membership before any `createAdminClient()` usage.
  - Updated `middleware.ts` to protect `/admin/:path*` routes (excluding `/admin/login`), rejecting non-admin customer accounts.
  - Built dedicated `/admin/login` portal.
- **Responsive Admin Shell, Overview & Product CRUD (`components/admin/AdminShell.tsx`, `components/admin/ProductForm.tsx`, `app/admin/(dashboard)/*`, `app/api/v1/admin/*`, `lib/validators/adminSchemas.ts`):**
  - Built responsive admin sidebar/drawer shell and `/admin` Overview dashboard + `GET /api/v1/admin/overview`.
  - Built `GET, POST /api/v1/admin/products`, `GET, PATCH, DELETE /api/v1/admin/products/[id]`, and `POST, DELETE /api/v1/admin/upload` with Zod validation, MIME/extension/size/path validation, and `/admin/products`, `/admin/products/new`, `/admin/products/[id]` pages.

### Verified (2026-12-04)
- `npm run typecheck`, `npm run lint`, and `npm run build` passed cleanly after Segment 1 edits.

---

## [1.6.2] - 2026-12-04

### Changed - Demo Content Cleanup & Single Test Product Seed
- **Removed Fake/Demo Product Catalog (`lib/sample-data.ts`, `app/page.tsx`, `components/storefront/ProductCard.tsx`, `components/storefront/ProductCardCompact.tsx`):**
  - Removed `SAMPLE_PRODUCTS` and `SampleProduct` completely from `lib/sample-data.ts` and deleted unused demo `ProductCard.tsx` and `ProductCardCompact.tsx` components.
  - Updated `app/page.tsx` to render strictly live Supabase catalog products (`All Products (0)` with a clean quiet-luxury empty-state card `"New Collection Arriving Soon"` when no real products exist).
- **Single Temporary Test Product SQL Seed (`supabase/seeds/001_single_test_product.sql`):**
  - Added an idempotent, non-destructive SQL seed script to insert exactly one temporary test product (`Maison Élan Test Tote`, slug `maison-elan-test-tote`, SKU `ME-TEST-001`, category `Handbags`, price `$120.00`, compare-at `$150.00`, stock `5`, status `ACTIVE`) for manual execution in Supabase SQL Editor.

### Verified (2026-12-04)
- `npm run typecheck`, `npm run lint`, and `npm run build` passed with zero errors/warnings.

---

## [1.6.1] - 2026-12-04

### Changed - Mobile Responsiveness Audit & Fixes
- **Global & Navigation (`app/globals.css`, `components/storefront/Navbar.tsx`, `components/storefront/MobileMenu.tsx`, `components/storefront/Footer.tsx`):**
  - Added `overflow-x: clip` on `html` and `body` to prevent horizontal scroll while preserving sticky positioning.
  - Added `min-w-0` on the desktop/tablet inline search bar (`Navbar.tsx`) and tightened `320px` header spacing/typography so the Cart button never clips at `320px` or `768px`.
  - Added `Home` link and `overflow-y-auto` to `MobileMenu.tsx` for small/short screens.
  - Added `min-w-0` to the footer newsletter `<input>` to prevent flex overflow on `320px`.
- **Homepage & Product Cards (`app/page.tsx`, `components/storefront/HeroBannerCarousel.tsx`, `components/storefront/CatalogProductCard.tsx`, `components/storefront/ProductCardCompact.tsx`, `components/storefront/CollectionCatalogView.tsx`):**
  - Hidden side carousel arrows on `< 640px` (`hidden sm:flex`) and adjusted mobile hero padding so text never touches/overlaps arrows at `320px`/`375px`.
  - Updated product grids to 1 column at `320px` and 2 columns from `375px` (`grid-cols-1 min-[375px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4`), with responsive card heights and always-visible mobile wishlist heart buttons (`opacity-100 md:opacity-0 md:group-hover:opacity-100`).
- **Product Detail, Drawers, Checkout & Account (`app/product/[slug]/ProductDetailView.tsx`, `components/storefront/CartDrawer.tsx`, `components/storefront/WishlistDrawer.tsx`, `app/checkout/page.tsx`, `app/account/AccountDashboardView.tsx`):**
  - Added bottom padding (`pb-24 lg:pb-10`) on product pages for the sticky mobile bar, enlarged mobile color/size/quantity tap targets, added a wishlist toggle button, and replaced hardcoded `$` with `formatPrice(currentPrice)` on the sticky bar.
  - Refined drawer padding/tap targets (`CartDrawer.tsx`, `WishlistDrawer.tsx`), stacked checkout header cleanly (`app/checkout/page.tsx`), made `/account` tabs a 2-column grid on mobile, and fixed `/account` wishlist/catalog links to `/shop/handbags` and `/product/[slug]`.

### Verified (2026-12-04)
- Browser-verified on `http://localhost:3005` across `320x800`, `375x812`, `390x844`, `430x932`, `768x1024`, `1024x768`, and `1440x900` (`horizontallyScrollable = false` across all tested widths, header Cart button fits at `320px`/`768px`, hero has zero arrow overlap, mobile menu opens/closes with all links, CartDrawer & Footer fit cleanly at `320px`/`375px`).

---

## [1.6.0] - 2026-12-04

### Added - Phase 6: Customer Accounts & Wishlist
- **Authentication & Session Management (`middleware.ts`, `app/auth/callback/route.ts`, `app/auth/*`):**
  - Updated `middleware.ts` to refresh Supabase SSR auth sessions (`supabase.auth.getUser()`) alongside currency/country cookies.
  - Added `/auth/callback` route handler (`exchangeCodeForSession`) with open-redirect validation and `public.customers` profile auto-provisioning.
  - Added `/auth/login`, `/auth/register`, `/auth/forgot-password`, and `/auth/reset-password` responsive quiet-luxury pages with Zod/form validation and automatic guest-to-user cart merge on login.
- **Customer Profile & Saved Addresses (`lib/validators/accountSchemas.ts`, `app/api/v1/account/profile/route.ts`, `app/api/v1/account/addresses/route.ts`, `app/api/v1/account/addresses/[id]/route.ts`, `app/account/page.tsx`, `app/account/AccountDashboardView.tsx`):**
  - Added `GET`/`PATCH /api/v1/account/profile` (restricted to editable profile fields; protected `id` and `email` cannot be changed).
  - Added `GET`/`POST /api/v1/account/addresses` and `PATCH`/`DELETE /api/v1/account/addresses/[id]` with default shipping/billing handling and strict `customer_id = auth.uid()` ownership checks.
  - Built `/account` server-protected dashboard with Profile, Addresses, Wishlist, and Order History tabs.
- **Live Wishlist & Guest Cart Merging (`app/api/v1/wishlist/route.ts`, `app/api/v1/cart/merge/route.ts`, `components/storefront/WishlistContext.tsx`, `components/storefront/WishlistDrawer.tsx`, `components/storefront/CatalogProductCard.tsx`):**
  - Connected wishlist to Supabase `wishlists` table and live `products` catalog, removing `SAMPLE_PRODUCTS` from wishlist.
  - Added `POST /api/v1/cart/merge` to merge guest cart items into authenticated `carts`/`cart_items` with server-side availability, stock, and price revalidation.

### Verified (2026-12-04)
- `npm run typecheck` passed (`tsc --noEmit` exit 0).
- `npm run lint` passed (`next lint` zero errors/warnings).
- `npm run build` passed (`next build` compiled all static & dynamic routes cleanly).
- Live endpoint checks verified `200 OK` on `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`, and `GET /api/v1/wishlist` (`ownership: "guest"`), redirect from `/account` to `/auth/login` when unauthenticated, and `401 UNAUTHORIZED` on unauthenticated `/api/v1/account/profile`, `/api/v1/account/addresses`, `/api/v1/cart/merge`, and `POST /api/v1/wishlist`.

---

## [1.5.0] - 2026-12-04

### Added - Phase 5: Cart & Checkout
- **Cart & Checkout Validators (`lib/validators/cartSchemas.ts`):**
  - Added strict Zod schemas for `CartItemInputSchema`, `CartPatchInputSchema`, `CartSyncInputSchema`, and `CreateCheckoutSchema`.
- **Server-Side Cart Validation, Pricing & Signed Guest Sessions (`lib/data/cart.ts`):**
  - Implemented `validateAndPriceCartItems()` to validate variant availability, active product/category status, and stock limits against Supabase, computing authoritative prices and totals on the server.
  - Implemented HMAC-SHA256 signed `HttpOnly` guest session cookies (`getOrCreateGuestSession`, `verifyGuestSessionToken`).
- **Cart & Checkout APIs (`app/api/v1/cart/route.ts`, `app/api/v1/cart/sync/route.ts`, `app/api/v1/checkout/session/route.ts`):**
  - Implemented `GET`, `POST`, `PATCH`, `DELETE /api/v1/cart` supporting authenticated Supabase `carts`/`cart_items` persistence (via RLS) and server-validated guest sessions.
  - Implemented `POST /api/v1/cart/sync` for live stock and active-currency price synchronization.
  - Implemented `POST /api/v1/checkout/session` with server-side stock/price verification, active `shipping_zones` lookup, idempotency-key duplicate protection, and `PENDING_PAYMENT`/`UNPAID` order preparation (`orders` + `order_items` persistence when `service_role` is provisioned).
- **Storefront Cart Drawer & Checkout UI (`components/storefront/CartContext.tsx`, `components/storefront/CartDrawer.tsx`, `components/storefront/StorefrontShell.tsx`, `app/checkout/page.tsx`, `app/product/[slug]/ProductDetailView.tsx`):**
  - Added slide-out `CartDrawer` with quantity adjusters, stock caps, item removal, and live subtotal.
  - Added responsive `/checkout` page with validated delivery form, server-synced order summary, and order reference confirmation view.

---

## [1.4.0] - 2026-12-04

### Added - Phase 4: International Currency & WhatsApp Integration
- **Currency Formatting & Supabase Rates API (`lib/currency/formatCurrency.ts`, `app/api/v1/currencies/route.ts`):**
  - Implemented `GET /api/v1/currencies` querying `public.currency_rates` where `is_active = true` (respecting `is_active` so inactive placeholder `GBP`, `AED`, `CAD` rates are never activated prematurely).
  - Implemented `convertUsdPrice()`, `formatCurrencyAmount()`, and `formatUsdPrice()` with `USD` as the base currency and safe decimal/symbol formatting.
- **Global Currency Context (`components/storefront/CurrencyContext.tsx`, `StorefrontShell.tsx`, `Navbar.tsx`, `CurrencySelector.tsx`):**
  - Persists selected country (`US`, `GB`, `AE`, `CA`) in `localStorage` and cookies, fetches active currencies from `/api/v1/currencies`, and reflects active currency symbols across `CatalogProductCard`, `SearchModal`, `Navbar`, and `ProductDetailView`.
  - Clearly indicates in `CurrencySelectorModal` when a country's local currency rate is pending and billed in base `USD`.
- **WhatsApp Concierge Message & Order Intent API (`lib/whatsapp/messageGenerator.ts`, `lib/validators/whatsappSchemas.ts`, `app/api/v1/whatsapp-order/route.ts`, `components/storefront/WhatsAppCTA.tsx`, `app/product/[slug]/ProductDetailView.tsx`):**
  - Added Zod-validated `POST /api/v1/whatsapp-order` resolving authoritative active currency and product/variant prices server-side (preventing client-side price manipulation) and generating structured `wa.me` deep links containing product name, variant SKU, color, size, quantity, displayed currency, price, and canonical product URL.
  - Wired `WhatsAppCTA` on PDP to call `/api/v1/whatsapp-order` with graceful fallback and optional `service_role` telemetry logging when provisioned.

---

## [1.3.9] - 2026-12-04

### Verified - Phase 3 Live Supabase Database Integration
- **Environment & Connection:**
  - Verified live connection to Supabase project (`tmxqmnvlypxmqauayjos.supabase.co`) using `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` via `@supabase/ssr` server client.
- **Live Endpoint Verification (against migrated 15-table PostgreSQL schema):**
  - `GET /api/health` — **HTTP 200** (`status: "OPERATIONAL"`, `configLoaded` all `true`).
  - `GET /api/v1/categories` — **HTTP 200** (`success: true`, `totalCategories: 0`, zero schema-cache/RLS errors).
  - `GET /api/v1/products` — **HTTP 200** (`success: true`, `totalItems: 0`, `page: 1`, `limit: 12`, zero column/join/RLS errors).
  - `GET /api/v1/products?category=handbags&sort=newest&page=1&pageSize=8` — **HTTP 200** (`success: true`, `limit: 8`).
- **Notes:**
  - Zero `PGRST205` schema-cache errors, missing columns, or permission/RLS errors observed.
  - Database tables `categories` and `products` currently contain `0` rows (no fake products inserted); non-empty row rendering and `/product/[slug]` 200 response will be verified once real catalog data is seeded.

---

## [1.3.8] - 2026-12-02

### Security - Supabase Initial Migration Hardening (Phase 2)
- **WhatsApp Intent Permissions (`supabase/migrations/20261202150000_initial_ecommerce_schema.sql`):**
  - Removed the public `INSERT` RLS policy on `public.whatsapp_order_intents` and revoked all table privileges (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) from `anon` and `authenticated`, reserving intent logging for future validated server-side APIs (`service_role`).
- **Explicit Least-Privilege Table Grants:**
  - Added `REVOKE ALL` from `anon, authenticated` across all 15 tables while preserving `service_role` access.
  - Granted `SELECT` only to `anon, authenticated` on the 7 public catalog/reference tables (`categories`, `products`, `category_attributes`, `product_variants`, `product_images`, `currency_rates`, `shipping_zones`).
  - Granted `authenticated`-only self-service privileges matching RLS on `customers` (`SELECT, INSERT, UPDATE`), `customer_addresses`, `carts`, `cart_items`, `wishlists` (`SELECT, INSERT, UPDATE, DELETE`), and read-only `SELECT` on `orders` and `order_items`.
- **Guest Session Owner Checks:**
  - Tightened `chk_carts_owner` and `chk_wishlists_owner` so `guest_session_id` must be either `NULL` or non-empty after trimming whitespace, even when `customer_id` is present.

---

## [1.3.7] - 2026-12-02

### Security - Supabase Initial Migration Hardening (Phase 1)
- **Catalog RLS Hardening (`supabase/migrations/20261202150000_initial_ecommerce_schema.sql`):**
  - Updated `products`, `category_attributes`, `product_variants`, and `product_images` `SELECT` policies to verify both `products.status = 'ACTIVE'` and `categories.is_active = TRUE`.
  - Restricted `whatsapp_order_intents` public `INSERT` policy (`WITH CHECK`) so `converted_to_order_id IS NULL`, `is_contacted_by_sales = FALSE`, `price_at_click >= 0`, `generated_message` is non-empty, and referenced product/variant belong to active catalog records (with documentation noting server-side API validation for production rate-limiting and price integrity).
- **Function, Constraints & Idempotency:**
  - Added `SET search_path = public` to `public.set_updated_at()`.
  - Added `chk_carts_owner` check constraint and partial unique indexes (`uq_carts_customer`, `uq_carts_guest_session`) on `public.carts`.
  - Added `chk_wishlists_owner` check constraint and `uq_wishlists_guest_product` partial unique index on `public.wishlists`.
  - Added `DROP POLICY IF EXISTS` before every `CREATE POLICY` for safe reruns, and added `Customers insert own profile` (`auth.uid() = id`) on `public.customers`.
  - Documented placeholder currency/shipping seed values (`ON CONFLICT DO NOTHING`) and omitted admin policies (relying on server-only `service_role` until admin auth is implemented).

---

## [1.3.6] - 2026-12-02

### Fixed - Phase 3 Final Audit Bug Fixes
- **Search Wildcard Double-Escaping (`components/storefront/SearchModal.tsx`, `app/api/v1/products/route.ts`):**
  - Removed client-side wildcard escaping from `SearchModal` so only the trimmed query is encoded and sent.
  - Consolidated `LIKE` wildcard escaping (`\`, `%`, `_`) exclusively on the server in `GET /api/v1/products`.
- **Initial & Color-Switch Purchasable Size Selection (`app/product/[slug]/ProductDetailView.tsx`):**
  - Updated initial variant selection to pick the first purchasable variant instead of blindly selecting `sizesForColor[0]`.
  - Updated `handleColorChange` to select the first purchasable size for the newly chosen color, or leave size unselected (`''`) when none is purchasable.
  - Removed unavailable-variant fallback and ensured WhatsApp concierge metadata never references an unavailable variant SKU/price.
- **Strict TypeScript in Related Products (`lib/data/catalog.ts`):**
  - Added explicit `RelatedProductRow` interface and removed `any` casts in `getProductDetailBySlug`.

---

## [1.3.5] - 2026-12-02

### Added - Phase 3 (Step 7): Live Product Search Integration
- **Live Storefront Search (`components/storefront/SearchModal.tsx`):**
  - Replaced hardcoded `SAMPLE_PRODUCTS` filtering with live `GET /api/v1/products?search=<query>&pageSize=8` queries against the Supabase product catalog.
  - Added 300ms debouncing with `AbortController` request cancellation and a minimum 2-character query threshold to avoid unnecessary database requests.
  - Sanitized search input before encoding (trimming and escaping Postgres `LIKE` wildcards `%`, `_`, `\`).
  - Implemented all 5 UI states while preserving the existing luxury modal design: idle (Explore Core Collections quick-links), loading spinner, results list (thumbnail, category name, title, formatted price), empty results, and neutral error state with collection/WhatsApp fallback links.
  - Added keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`) with ARIA listbox/option attributes and focus management.
- **Verification:**
  - TypeScript check (`npm run typecheck`): 0 errors.
  - ESLint check (`npm run lint`): 0 warnings, 0 errors.
  - Production build (`npm run build`): Passed. (Live DB search not tested at runtime due to placeholder Supabase credentials in `.env.local`.)

---

## [1.3.4] - 2026-11-30

### Added - Phase 3 (Step 6): Dynamic Product Detail Page (PDP) Integration
- **Server-Side Product Detail Helper (`lib/data/catalog.ts`):**
  - Implemented `getProductDetailBySlug()` for dynamic Server Component execution.
  - Queries active products (`status = 'ACTIVE'`) with active categories (`is_active = true`) by product slug.
  - Performs relational joins on categories, variants, display-ordered images, and category technical attributes.
  - Fetches up to 4 complementary/related pieces from the same category for the "Curated Selection" section.
  - Returns honest catalog updating notice when placeholder credentials are in use, without silent mock data fabrication.
- **Dynamic Product Detail Page (`app/product/[slug]/page.tsx`):**
  - Converted into a Server Component with dynamic routing (`ƒ /product/[slug]`).
  - Calls `notFound()` when a product does not exist, is inactive, or has an invalid slug.
  - Displays a brand-aligned catalog connection state with WhatsApp concierge assistance card when database credentials are not yet provisioned.
- **Enhanced Product Detail View (`app/product/[slug]/ProductDetailView.tsx`):**
  - Migrated from legacy sample data types to strict `FormattedProductDetail` interface.
  - Implemented dynamic color swatch filtering and size selection.
  - Added strict out-of-stock and purchasability controls: prevents customer selection of out-of-stock sizes and disables "Add to Shopping Bag" when variant is unavailable (`isPurchasable === false`).
  - Displays dynamic stock indicators ("In Stock", "Low Stock: Only X remaining", or "Sold Out in selected option").
  - Dynamically computes variant effective price (supporting variant price overrides and compare-at pricing).
  - Integrated real product, SKU, variant, color, size, price, and quantity metadata into the WhatsApp ordering message.
  - Rendered real technical specifications: Dimensions, Strap Drop, Heel Height, Closure, Toe Style, and Materials.
- **Verification:**
  - TypeScript check (`npm run typecheck`): 0 errors.
  - ESLint check (`npm run lint`): 0 warnings, 0 errors.
  - Production build (`npm run build`): Successfully compiled dynamic route `ƒ /product/[slug]`.

---

## [1.3.3] - 2026-11-30

### Added - Phase 3 (Step 5): Dynamic Product Collection Pages Integration
- **Server-Side Category Catalog Helper (`lib/data/catalog.ts`):**
  - Implemented `getCategoryCatalog()` for server components using SSR Supabase client (`lib/supabase/server.ts`).
  - Supports category slug filtering (`category.slug`), title search (`title ilike`), sorting (`featured`, `newest`, `price_asc`, `price_desc`), and database-level range pagination.
  - Returns structured `CatalogResult` with total items count, pagination metadata, and catalog availability indicator.
  - Gracefully detects placeholder environment credentials and surfaces an honest, brand-aligned catalog connection notice without invented mock fallback products.
- **Dedicated Catalog Card Component (`components/storefront/CatalogProductCard.tsx`):**
  - Renders 4:5 luxury aspect ratio product card strictly adhering to `ProductCardData` contract.
  - Implements dynamic "Featured" badge and "Sold Out" indicator when no purchasable variant exists (`isAvailable === false`).
  - Preserves price and compare-at strikethrough price display, color swatches, and subtle wishlist toggle.
- **Dynamic Interactive Catalog View (`components/storefront/CollectionCatalogView.tsx`):**
  - Added in-collection search input with instant clear action.
  - Added dynamic sort dropdown updating URL parameters via Next.js navigation.
  - Built comprehensive states: Loading, No Results Found with clear button, Catalog Connecting state with WhatsApp concierge assistance card, and pagination controls (Previous / Next).
- **Connected Storefront Collection Routes:**
  - `app/shop/handbags/page.tsx`: Converted to dynamic Server Component consuming live `handbags` catalog.
  - `app/shop/shoes/page.tsx`: Converted to dynamic Server Component consuming live `shoes` catalog.
  - `app/shop/sandals/page.tsx`: Converted to dynamic Server Component consuming live `sandals` catalog.
- **Verification:**
  - TypeScript check (`npm run typecheck`): 0 errors.
  - ESLint check (`npm run lint`): 0 warnings, 0 errors.
  - Production build (`npm run build`): Successfully compiled dynamic collection routes `ƒ /shop/handbags`, `ƒ /shop/shoes`, `ƒ /shop/sandals`.

---

## [1.3.2] - 2026-11-30

### Added - Phase 3 (Step 4): Single Product Detail API Implementation
- **Implemented `GET /api/v1/products/[slug]` Route Handler (`app/api/v1/products/[slug]/route.ts`):**
  - Uses server-side Supabase client (`lib/supabase/server.ts`) with cookie management and anonymous public key.
  - Queries active products (`status = 'ACTIVE'`) with active categories (`categories.is_active = true`) by product slug.
  - Selects and joins categories, product variants, display-ordered images, and category-specific technical attributes.
  - Returns `404 NOT_FOUND` when slug does not exist or product is not active.
  - Derives variant stock purchasability (`isPurchasable = is_available && stock_quantity > 0`) while preserving out-of-stock variants so storefront can render sold-out badges/swatches.
  - Calculates dynamic effective price taking variant price overrides into account.
  - Encapsulates database errors safely into standard `500 INTERNAL_ERROR` responses without internal schema leak.
- **Updated Product Types (`types/product.types.ts`):**
  - Added `FormattedProductDetail` interface adhering strictly to the database schema.
- **Updated Documentation (`API_DOCUMENTATION.md`):**
  - Updated section `2.2 Get Product Details by Slug` with complete response schema, attributes, variants, and 404 error envelope.
- **Verification:**
  - TypeScript check (`npm run typecheck`): 0 errors.
  - ESLint check (`npm run lint`): 0 warnings, 0 errors.
  - Production build (`npm run build`): Successfully compiled dynamic route `ƒ /api/v1/products/[slug]`.

---

## [1.3.1] - 2026-11-30

### Added - Phase 3 (Step 3): Categories API Implementation
- **Implemented `GET /api/v1/categories` Route Handler (`app/api/v1/categories/route.ts`):**
  - Uses server-side Supabase client (`lib/supabase/server.ts`) with cookie management and public anon key.
  - Fetches active categories only (`is_active = true`), ordered by `display_order` ascending.
  - Automatically maps and supports parent-child hierarchical relations (`parentId` / `children`) based on existing schema.
  - Formats response to camelCase fields: `id`, `name`, `slug`, `description`, `parentId`, `displayOrder`, `bannerImageUrl`, `isActive`, `children`.
  - Encapsulates database errors safely without exposing PostgreSQL internal details.
- **Added Category Types (`types/category.types.ts`):**
  - Defined strict TypeScript interfaces `CategoryWithChildren` and `FormattedCategory`.
- **Updated API Documentation (`API_DOCUMENTATION.md`):**
  - Added section `2.0 Get Categories (Catalog Taxonomy)` with contract specification and JSON response example.
- **Verification:**
  - TypeScript check (`npm run typecheck`): 0 errors.
  - ESLint check (`npm run lint`): 0 warnings, 0 errors.
  - Production build (`npm run build`): Successfully compiled dynamic route `ƒ /api/v1/categories`.

---

## [1.3.0] - 2026-11-30

### Added - Phase 3 (Step 2): Products API Implementation
- **Implemented `GET /api/v1/products` Route Handler (`app/api/v1/products/route.ts`):**
  - Integrated with server-side Supabase client (`lib/supabase/server.ts`) adhering to project SSR and cookie handling patterns.
  - Query parameter validation using Zod (`ProductListQuerySchema` in `lib/validators/productSchemas.ts`) with strict sanitization:
    - `category`: optional slug filter matching active categories.
    - `search`: case-insensitive partial match on product title (`ilike`).
    - `sort`: supported ordering (`newest`, `price_asc`, `price_desc`).
    - `page` & `pageSize`: page-based pagination with upper ceiling limit of 50 items.
  - Return only active products (`products.status = 'ACTIVE'`) and active categories (`categories.is_active = true`).
  - Derived product availability directly from variant inventory data (`is_available = true` and `stock_quantity > 0`) without inventing non-existent database columns.
  - Strict standard JSON response envelopes (`success`, `data`, `meta.pagination`, and typed error handling).
  - Secure implementation without exposing service-role keys or sensitive credentials.
- **Verification:**
  - TypeScript check (`npm run typecheck`): 0 errors.
  - ESLint check (`npm run lint`): 0 warnings, 0 errors.
  - Production build (`npm run build`): Successfully compiled dynamic route `ƒ /api/v1/products`.

---

## [1.2.3] - 2026-11-29

### Added
- Phase 2.4 – Final shipping copy corrections.

### Added
- Phase 2.3: Content neutralization & prototype disclosures (shipping/returns copy, announcement bar, WhatsApp CTA disclaimer).

### Planned for Phase 3:
- Database catalog integration with live Supabase PostgreSQL queries.
- Product inventory management and variant matrix.
- Advanced filtering (color swatches, heel heights, leather materials, price range).
- Dynamic breadcrumbs and catalog pagination.

---

## [1.2.2] - 2026-11-29

### Redesigned - Phase 2.2: Commercial Luxury E-Commerce Redesign (Quiet Luxury Architecture)
- **Visual Direction & Color Palette Overhaul:**
  - Replaced the dark, artificial, generic AI-generated aesthetic with a refined, modern quiet luxury shopping experience inspired by The Row, COS, and Celine.
  - Implemented restrained palette: Background (`#FFFFFF`), Secondary background (`#F8F7F5`), Primary text (`#171717`), Secondary text (`#777777`), Borders (`#EAE8E5`), Accent (`#B59A78`).
  - Removed tacky glowing sparkles, overly heavy black hero blocks, and excessive gold embellishments.
- **Product & Editorial Photography Studio Overhaul:**
  - Removed all counterfeit/mismatched third-party brand imagery (Gucci GG Marmont bags, Nike running sneakers masquerading as loafers/slides, and ALDO pumps).
  - Produced and staged 100% unbranded, studio-calibrated, high-resolution product photography on neutral off-white backdrops with a uniform 3:4 aspect ratio across all 9 catalog pieces (`/images/products/`).
  - Generated bright daylight high-fashion editorial imagery for homepage hero banner and category cards (`/images/hero/`, `/images/categories/`).
- **Header & Navigation Refinement:**
  - Restyled announcement bar with `#F8F7F5` neutral luxury finish and subtle font sizing.
  - Standardized compact `h-16` navbar with refined `MAISON ÉLAN` serif kerning, category links, search trigger, account (`User`) icon, wishlist indicator, and shopping bag trigger.
- **Commercial 9-Step Homepage Hierarchy:**
  1. Minimal announcement bar with currency selector and concierge link.
  2. Bright daylight high-fashion hero banner with restrained typography and dual CTAs.
  3. Clean category cards grid (Women's Handbags, Shoes, Sandals).
  4. New Arrivals 4-column product grid with 3:4 studio photography and subtle wishlist toggles.
  5. Signature Pieces / Best Sellers 4-column grid.
  6. Minimal, authentic brand statement on `#F8F7F5` background.
  7. WhatsApp VIP Concierge ordering card.
  8. Minimal newsletter subscription module with simulated prototype state.
  9. Clean, comprehensive light-luxury footer with customer care, category navigation, and legal disclaimers.
- **Product Detail Page (PDP) Commercial Modernization:**
  - Restructured layout with clean sticky gallery, thumbnail selector, and clear breadcrumbs.
  - Added interactive **Quantity Selector (`-` / `+`)**.
  - Retained size selector with Size Guide modal and color swatches.
  - Added commercial dual action: prominent "Add to Shopping Bag" + "Order on WhatsApp" button with honest prototype disclosure.
  - Cleaned accordions into Product Specifications and Shipping & Returns.
- **Static Pages & Modals Redesign:**
  - `app/about/page.tsx`: Rewritten into clean off-white layout focusing on genuine brand principles, architectural design, and longevity.
  - `app/contact/page.tsx`: Cleaned form fields, concierge coordinates, and prototype disclaimer.
  - `app/shipping-returns/page.tsx`: Cleaned delivery matrix and 14-day policy terms on off-white cards.
  - `components/storefront/Footer.tsx`: Converted from heavy black to clean `#F8F7F5` light luxury styling.
- **Verification & Evidence:**
  - TypeScript compilation: `tsc --noEmit` exited 0 (Zero errors).
  - ESLint: `next lint` exited 0 (Zero errors/warnings).
  - Production build: `next build` generated 20/20 static pages cleanly.
  - Visual verification: Captured real headless Edge screenshots (`redesign_home_desktop_1440.png`, `redesign_home_mobile_390.png`, `redesign_pdp_desktop_1440.png`, `redesign_pdp_mobile_390.png`, `redesign_shop_handbags_1440.png`).

---

## [1.2.1] - 2026-11-29

### Audited & Refined - Phase 2.1: Storefront Quality, Content Neutralization & Functionality Audit
- **Visual Responsive Audits with Real Headless Edge Browser:**
  - Audited layouts across Mobile (375px & 390px), Tablet (768px), and Desktop (1440px).
  - Verified no horizontal scrollbar/overflow, proper 2-column mobile to 4-column desktop grids, sticky bottom action bar positioning, and responsive modals.
  - Captured verified browser evidence artifacts (`homepage_desktop_1440.png`, `homepage_tablet_768.png`, `homepage_mobile_390.png`, `homepage_mobile_375.png`, `pdp_desktop_1440.png`, `pdp_mobile_390.png`).
- **Content Authenticity & Unconfirmed Business Claims Cleansing:**
  - Neutralized specific geographic and tanning claims (Florence, Tuscany, certified Italian calfskin, Blake stitching) in `lib/sample-data.ts`, `app/page.tsx`, `app/about/page.tsx`, and collection pages.
  - Labeled unconfirmed business claims explicitly as `[Sample Material]`, `[Sample Specification]`, or `[Sample Concept]`.
  - Replaced specific operational commitments (14-day courier pickup, express delivery days, free shipping thresholds) with sample policy frameworks in `AnnouncementBar.tsx`, `Footer.tsx`, `ProductDetailView.tsx`, and `shipping-returns/page.tsx`.
  - Replaced unconfirmed corporate email (`concierge@maison-elan.com`) with sample placeholder (`concierge@example.com [Pending Brand Confirmation]`) in `lib/constants.ts`.
  - Removed fictitious Florentine street address in `app/contact/page.tsx` and replaced with `[Corporate Atelier / Dispatch Address Pending Client Confirmation]`.
- **Form Interaction Disclaimers:**
  - Added explicit UI prototype notices to Contact Us and Newsletter signup forms to prevent client ambiguity regarding frontend simulated states versus future Phase 5/7 backend API integration.
- **Verification:**
  - Verified clean TypeScript compilation (`tsc --noEmit`), zero ESLint warnings, and static generation of all 20 routes (`20/20` static HTML prerendered).

---

## [1.2.0] - 2026-11-29

### Added - Phase 2: Luxury UI/UX and Storefront Completed
- **Luxury Fashion Storefront Layouts:**
  - **Homepage (`app/page.tsx`):** Implemented full-width cinematic editorial hero section, Three Pillars category grid (Handbags, Shoes, Sandals), signature highlights grid, Florentine craftsmanship storytelling ("The Anatomy of Quiet Luxury"), new arrivals trio, and VIP WhatsApp concierge card.
  - **Women's Handbags Collection Page (`app/shop/handbags/page.tsx`):** Implemented editorial collection hero banner, subcategory filter pills (Totes, Crossbody, Evening Clutches, Shoulder Bags), sort dropdown, and 4-column product grid.
  - **Women's Shoes Collection Page (`app/shop/shoes/page.tsx`):** Implemented footwear hero banner, subcategory pills (Pointed Stilettos, Slingbacks, Loafers, Kitten Heels), sort bar, and ergonomic craftsmanship notice.
  - **Women's Sandals Collection Page (`app/shop/sandals/page.tsx`):** Implemented Mediterranean resort banner, subcategories (Slides, Strappy Evening, Espadrilles), and catalog grid.
  - **Reusable Product Detail Page Layout (`app/product/[slug]/page.tsx` & `ProductDetailView.tsx`):** Built split-screen PDP with multi-angle gallery, color swatches with active ring indicator, size selector, interactive International Size Guide modal (EU, US, UK, cm foot length conversion), dual CTAs (Add to Shopping Bag + Order on WhatsApp), luxury accordions (Craftsmanship, Dimensions/Specifications, Complimentary Shipping, Leather Care), and "Complete the Ensemble" recommendations carousel.
  - **About Us Page (`app/about/page.tsx`):** Brand philosophy ("The Discipline of Restraint"), Florentine leatherwork provenance, and three artisan pillars.
  - **Contact Us Page (`app/contact/page.tsx`):** Private client care inquiry form with timezone routing, salon direct coordinates, and direct WhatsApp concierge integration card.
  - **Shipping and Returns Information Page (`app/shipping-returns/page.tsx`):** International delivery matrix for USA, UK, UAE, and Canada; white-glove unboxing packaging guarantee; and 14-day return and exchange policy.
- **Core Reusable UI Components:**
  - `components/storefront/AnnouncementBar.tsx`: Top utility ribbon with complimentary express shipping notices and destination switcher trigger.
  - `components/storefront/Navbar.tsx`: Sticky editorial header with brand wordmark, category links, search trigger, wishlist counter, and mobile hamburger.
  - `components/storefront/MobileMenu.tsx`: Accessible slide-out navigation drawer with collection links, destination switcher, and concierge action.
  - `components/storefront/Footer.tsx`: Minimalist luxury footer with value pillars, newsletter capture, links, and copyright.
  - `components/storefront/ProductCard.tsx`: 4:5 aspect ratio luxury card, secondary image cross-fade on hover, color swatches, and wishlist toggle.
  - `components/storefront/CollectionBanner.tsx`: Editorial hero banner for category collections.
  - `components/storefront/CurrencySelector.tsx`: Presentation-only modal for destination country and currency selection (USA/USD, UK/GBP, UAE/AED, Canada/CAD).
  - `components/storefront/SearchModal.tsx`: Accessible dialog with live search filtering over sample catalog.
  - `components/storefront/WishlistDrawer.tsx`: Slide-out wishlist sheet with localStorage synchronization, empty state, and remove actions.
  - `components/storefront/WhatsAppCTA.tsx`: Visual luxury WhatsApp concierge action buttons and cards.
  - `components/storefront/StorefrontShell.tsx`: Unified layout wrapper managing wishlist state, modals, and navigation across all pages.
- **Sample Catalog Prototype (`lib/sample-data.ts`):**
  - Structured, easily replaceable temporary luxury sample products across Handbags, Shoes, and Sandals with specifications, colorways, and sizes for layout testing.

---

## [1.1.1] - 2026-11-29

### Security & Hardening - Phase 1.1 Improvements
- **Supabase Admin Server Protection:** Installed `server-only` and protected `lib/supabase/admin.ts`.
- **Environment Variable Validation Hardening:** Replaced non-null assertions with explicit checks; separated `publicEnv` and `serverEnv` in `lib/env.ts`.
- **Git Repository Initialization:** Initialized Git repository and confirmed `.gitignore` safety.

---

## [1.1.0] - 2026-11-29

### Added - Phase 1: Project Foundation and Infrastructure Completed
- Next.js 15 App Router, React 19, TypeScript strict mode, Tailwind CSS luxury tokens, Supabase multi-tier clients, edge middleware.

---

## [1.0.0] - 2026-11-29

### Added - Comprehensive Documentation & Architecture Baseline
