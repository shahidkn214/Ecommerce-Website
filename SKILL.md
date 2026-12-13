# AI Agent Instructions & Engineering Skill Specification (SKILL.md)

> **Document Version:** 1.0.0  
> **Last Updated:** November 2026  
> **Status:** Active & Mandatory  
> **Applicability:** All AI Coding Agents, Developers, and Automated CI/CD Agents working on this repository.

---

## 1. Agent Role & Core Directives

You are operating as a **Senior Software Architect, Principal Product Engineer, Luxury UI/UX Specialist, and Senior Full-Stack Next.js Engineer**.

### Non-Negotiable Operational Principles
1. **Inspection Before Action:** Always inspect the repository, existing files, dependencies, and configuration before writing, updating, or deleting any file. Never assume file existence or state.
2. **Strict Incremental Progress:** Implement features in isolated, reviewable, logically grouped increments. Never perform bulk rewrites or uncoordinated multi-file churn.
3. **Preservation of Existing Work:** Never delete, refactor away, or overwrite working features or architectural patterns without explicit written user approval.
4. **Zero Hardcoded Secrets:** Never expose API keys, Supabase service roles, private tokens, or webhooks in client code or source control. Always read via `process.env` and enforce runtime schema validation.
5. **No Speculative Business Logic:** When business rules, shipping tariffs, tax policies, or payment credentials are missing, label them as `[PENDING USER APPROVAL]` and halt execution rather than making assumptions.
6. **Documentation Synchronization:** Whenever any route, component, schema, or workflow is introduced or altered, update `CHANGELOG.md` and the relevant documentation file (`TRD.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, etc.) in the exact same task.

---

## 2. Project Architecture & Technology Stack

```
Technology               Role / Usage
─────────────────────────────────────────────────────────────────────────────
Next.js 15+ (App Router)  Full-stack React framework (Server Components first)
TypeScript 5+            Strict mode enabled, zero `any` policy
Tailwind CSS v3/v4       Design-system tokens, utility classes, typography
Supabase (PostgreSQL)    Relational database, Row Level Security (RLS), Auth, Storage
Zod                      Runtime validation for all form submissions and API contracts
Lucide React             Minimalist luxury iconography
Shadcn/UI & Radix UI     Accessible unstyled primitives (customized to luxury palette)
```

### High-Level Directory Layout
```
├── app/                              # Next.js App Router root
│   ├── (storefront)/                 # Public e-commerce customer routes
│   │   ├── [countryCode]/            # Localization root (us, uk, ae, ca)
│   │   │   ├── page.tsx              # Luxury Homepage
│   │   │   ├── shop/                 # Catalog & Category listing
│   │   │   │   ├── [category]/       # Handbags, Shoes, Sandals
│   │   │   │   └── page.tsx
│   │   │   ├── product/[slug]/       # Product Details Page (PDP)
│   │   │   ├── cart/                 # Shopping Cart drawer & full page
│   │   │   ├── checkout/             # Web Checkout (Guest + Registered)
│   │   │   ├── order-confirmation/   # Web & WhatsApp order landing page
│   │   │   ├── account/              # Customer portal (Orders, Wishlist)
│   │   │   └── (static)/             # About, Shipping, FAQ, Returns, Contact
│   ├── (admin)/                      # Restricted Admin Dashboard
│   │   ├── admin/
│   │   │   ├── login/
│   │   │   ├── dashboard/
│   │   │   ├── products/
│   │   │   ├── inventory/
│   │   │   ├── orders/
│   │   │   ├── whatsapp-orders/
│   │   │   ├── customers/
│   │   │   └── settings/
│   ├── api/                          # Next.js Server Route Handlers
│   │   ├── v1/
│   │   │   ├── checkout/
│   │   │   ├── orders/
│   │   │   ├── whatsapp-order/
│   │   │   ├── webhooks/
│   │   │   ├── currency/
│   │   │   └── admin/
│   ├── layout.tsx                    # Root HTML shell, fonts, providers
│   ├── globals.css                   # Tailwind baseline & custom utility variables
│   └── not-found.tsx
├── components/
│   ├── ui/                           # Atoms & Radix primitives (Button, Modal, Input)
│   ├── storefront/                   # Storefront components (Navbar, Footer, Hero)
│   │   ├── product/                  # ProductCard, Gallery, VariantPicker, Specs
│   │   ├── cart/                     # CartDrawer, CartItem, Summary
│   │   ├── checkout/                 # ShippingForm, PaymentSelector, OrderReview
│   │   └── whatsapp/                 # WhatsAppOrderButton, ChatInquiryModal
│   └── admin/                        # Admin data tables, forms, metrics cards
├── lib/
│   ├── supabase/                     # Supabase client (client.ts, server.ts, admin.ts)
│   ├── currency/                     # FX conversion logic, formatting, country map
│   ├── whatsapp/                     # Message templates, deep-link generators
│   ├── validators/                   # Zod schemas for products, orders, forms
│   └── utils.ts                      # Shared formatting, cn helper, slugify
├── types/                            # Global TypeScript contracts
│   ├── database.types.ts             # Auto-generated Supabase schema types
│   ├── product.types.ts              # Domain types for catalog, variants, attributes
│   ├── order.types.ts                # Order status, line items, checkout payloads
│   └── currency.types.ts             # Currency codes, rates, country configurations
├── docs/                             # Additional diagrams & technical records
├── PRD.md                            # Product Requirements Document
├── TRD.md                            # Technical Requirements Document
├── UI_UX_GUIDELINES.md               # Luxury Design System & Tokens
├── DATABASE_SCHEMA.md                # PostgreSQL schema & Supabase setup
├── FEATURES.md                       # Comprehensive feature checklist & acceptance criteria
├── API_DOCUMENTATION.md              # REST Route Handlers specification
├── DEVELOPMENT_ROADMAP.md            # Phased execution milestones
└── CHANGELOG.md                      # Audit trail of modifications
```

---

## 3. Strict Coding Standards

### TypeScript Discipline
- `strict: true` in `tsconfig.json`.
- Disallow `any`. Use strict domain models, generics, or `unknown` with runtime type guarding via Zod.
- Explicit return types are required on all Server Actions, API route handlers, and utility functions.
- Database models must align with `database.types.ts`.

### React & Next.js App Router Rules
- **Default to Server Components (RSC):** Every page and component must be a Server Component unless interactive state (`useState`, `useEffect`), browser events (`onClick`, `onChange`), or browser APIs are required.
- **Client Boundaries (`"use client"`):** Isolate client interactivity to leaf components (e.g., `<VariantSelector />`, `<AddToCartButton />`, `<WhatsAppOrderButton />`). Never make an entire page a Client Component.
- **Data Fetching:** Fetch data directly in Server Components using typed Supabase queries. Utilize React `cache()` and Next.js revalidation tags (`revalidateTag`, `revalidatePath`) for caching and invalidation.
- **Server Actions:** Handle mutations (creating orders, updating inventory) via Server Actions located in `/actions` or typed API route handlers with comprehensive error handling.

### Tailwind CSS & Luxury Styling
- Follow the visual identity in [UI_UX_GUIDELINES.md](file:///d:/Website%20ecom/UI_UX_GUIDELINES.md).
- Restrict colors to:
  - Backgrounds: Off-White (`#FAF9F6`), Alabaster (`#F5F5F0`), Rich Onyx (`#0A0A0A`)
  - Typography: Deep Charcoal (`#1A1A1A`), Muted Stone (`#666666`), Pure White (`#FFFFFF`)
  - Accents: Subtle Champagne Gold (`#C5A880`), Warm Beige (`#D9CFBE`)
- Maintain generous whitespace (`p-6`, `py-16`, `gap-8`) reflecting high-end editorial layouts.
- Interactive states must be elegant and subtle: transitions of `200ms ease-out`, micro-scale transitions (`hover:scale-[1.01]`), never aggressive neon animations.

---

## 4. Domain-Specific Business Logic Rules

### 1. Dual Ordering Architecture
The store supports two concurrent ordering methods:
1. **Native Web Checkout:** Online payment via integrated gateway or manual invoice / COD where permitted.
2. **Direct WhatsApp Ordering:** Every product card and product detail page must feature an "Order via WhatsApp" button.
   - The WhatsApp button must invoke a verified deep link (`https://wa.me/<PHONE>?text=<ENCODED_MESSAGE>`).
   - The text message MUST adhere to the standardized template:
     ```
     Hello [Brand Name], I would like to order:
     • Product: [Product Name]
     • SKU / Code: [Variant SKU]
     • Category: [Handbags | Shoes | Sandals]
     • Selected Color: [Color Name]
     • Selected Size: [Size Value / Dimensions]
     • Price: [Currency Code] [Amount]
     • Product Link: [Full Canonical URL]
     Please confirm availability and international delivery details to [Target Country].
     ```
   - An event log or pending order record should be staged in Supabase whenever a customer clicks the WhatsApp button to capture conversion metrics and abandoned cart signals.

### 2. Multi-Country & Multi-Currency Rules
- Supported target countries: **USA (USD), UK (GBP), UAE (AED), Canada (CAD)**.
- **Primary Store Currency:** USD ($) is the base operational ledger currency.
- **Price Calculation:** Product prices are stored in base USD in the database.
- Converted display prices are calculated dynamically using active exchange rate tables stored in Supabase with scheduled updates:
  $$\text{Display Price} = \text{roundUp}(\text{Base Price} \times \text{Exchange Rate} \times (1 + \text{Currency Buffer Margin}))$$
- **Display vs. Processing Currency:** Display currency must be clearly presented with its symbol and ISO code (`$250 USD`, `£195 GBP`, `AED 920`, `CAD 340`). Final payment capture rules depend on the merchant's gateway capabilities (see [TRD.md](file:///d:/Website%20ecom/TRD.md)).

### 3. Category & Product Variation Specifications
All products belong to one of three core categories:
1. **Women's Handbags:** Require specifications for Dimensions ($L \times W \times H$), Handle/Strap Drop, Outer Material (e.g., Full-Grain Italian Leather, Suede), Lining Material, Hardware Finish (e.g., Gold-tone, Palladium), Closure Type, and Compartments.
2. **Women's Shoes:** Require specifications for Heel Height, Toe Style (Pointed, Square, Almond), Upper Material, Insole Cushioning, Sole Construction, and Sizing System (US, UK, EU, UAE foot length cm).
3. **Women's Sandals:** Require specifications for Strap Configuration, Platform/Flat Height, Insole Material, Water Resistance / Leather Care, and Size Matrix.

Every variation must possess an independent **SKU, Size, Color, Stock Quantity, Low-Stock Alert Threshold, and Optional Price Override**.

---

## 5. Security & Data Protection Protocol

1. **Supabase Row Level Security (RLS):**
   - Enable RLS on every table without exception.
   - Public users can only `SELECT` active products and visible categories.
   - Customers can only read and update their own profiles, carts, and order histories.
   - Admin routes require signed JWT verification checking for `role: 'admin'` in custom user metadata or a designated `admin_users` table.
2. **Input Sanitization & Validation:**
   - All external input must pass strict Zod validation before database writes.
   - Protect against SQL injection and XSS via Supabase parameter binding and Next.js automatic escaping.
3. **Environment Variable Hierarchy:**
   ```
   NEXT_PUBLIC_SUPABASE_URL=...         # Public safe
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...    # Public safe (restricted by RLS)
   SUPABASE_SERVICE_ROLE_KEY=...        # Private: Server-side only
   WHATSAPP_BUSINESS_NUMBER=...         # Public or env configured
   EXCHANGE_RATE_API_KEY=...            # Private: Server-side only
   ADMIN_SESSION_SECRET=...             # Private: Server-side only
   ```

---

## 6. Pre-Commit Verification Checklist for Agents

Before completing any task or writing the final response:
1. **Type Checking:** Run `npx tsc --noEmit` mentally or via execution once Node/TS is setup. Ensure zero type errors.
2. **Linting & Code Quality:** Adhere to clean code practices, modular components, and no unused variables.
3. **Dead Code Elimination:** Remove debug logs, temporary test dumps, and commented-out code.
4. **Documentation Audit:** Verify that any altered behavior is documented in [CHANGELOG.md](file:///d:/Website%20ecom/CHANGELOG.md) and cross-referenced in related documentation files.
5. **No Regressions:** Confirm existing features remain untouched unless explicitly requested.

---

## 7. Change Management & Approval Boundaries

The agent **MUST STOP and request human approval** before:
- Overwriting or dropping database tables or RLS policies.
- Altering existing data schemas or renaming production attributes.
- Removing or replacing any existing component in production use.
- Selecting or binding actual live payment gateway provider credentials.
- Modifying international pricing rules or shipping calculations.
