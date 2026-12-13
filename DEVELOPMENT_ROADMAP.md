# Phased Development Roadmap & Execution Strategy (DEVELOPMENT_ROADMAP.md)
# Luxury Fashion E-Commerce Platform

> **Document Version:** 1.0.0  
> **Status:** Execution Baseline  
> **Target Production Launch:** Q2 2027  
> **Related Documents:** [SKILL.md](file:///d:/Website%20ecom/SKILL.md) | [PRD.md](file:///d:/Website%20ecom/PRD.md) | [TRD.md](file:///d:/Website%20ecom/TRD.md) | [FEATURES.md](file:///d:/Website%20ecom/FEATURES.md)

---

## 1. Roadmap Overview & Strategic Phasing

The development lifecycle is divided into **7 disciplined phases**. Each phase contains explicit acceptance gates that must be verified before proceeding to the subsequent phase.

```mermaid
gantt
    title Luxury E-Commerce Engineering Timeline
    dateFormat  YYYY-MM-DD
    section Core Foundation
    Phase 1: Project Setup & Database Scaffolding      :p1, 2027-01-01, 10d
    Phase 2: Luxury Design System & Catalog Engine   :p2, after p1, 14d
    section Commerce & Concierge
    Phase 3: Multi-Currency & WhatsApp Ordering      :p3, after p2, 10d
    Phase 4: Cart, Checkout & Payment Integration    :p4, after p3, 14d
    section Portals & Admin
    Phase 5: Customer Portal & Wishlist              :p5, after p4, 8d
    Phase 6: Admin Operations & Order Pipeline       :p6, after p5, 12d
    section Launch Hardening
    Phase 7: QA, Security Audit & Global Deployment  :p7, after p6, 10d
```

---

## 2. Detailed Phase Breakdowns

### Phase 1: Architecture, Scaffolding & Database Foundation
- **Goals:** Establish the clean Next.js 15 App Router structure, configure Tailwind design tokens, initialize Supabase PostgreSQL schema, and verify RLS policies.
- **Key Deliverables:**
  - `package.json` initialization with Next.js, React 19, TypeScript, Tailwind CSS, Lucide React, and Supabase SSR.
  - Base layout, fonts (`Cormorant Garamond` + `Inter`), and luxury CSS variables.
  - Supabase client initialization (`lib/supabase/client.ts`, `server.ts`, `admin.ts`).
  - DDL schema execution in Supabase (`categories`, `products`, `variants`, `images`, `currency_rates`, `orders`).
  - Strict TypeScript type generation (`types/database.types.ts`).
- **Phase Gate (Exit Criteria):**
  - Zero TypeScript compile errors (`tsc --noEmit`).
  - Supabase connection verified via health-check query.
  - Initial seed data (Handbags, Shoes, Sandals categories) populated.

---

### Phase 2: Product Catalog, Media Pipeline & Rich PDP
- **Goals:** Build the high-fashion storefront, collection listing pages (PLP), dynamic filter system, and luxury Product Details Pages (PDP).
- **Key Deliverables:**
  - Reusable luxury components: `<ProductCard />`, `<PriceDisplay />`, `<ColorSwatch />`.
  - Category listing pages with multi-faceted filtering (Color, Heel Height, Material, Price).
  - High-resolution PDP with interactive image zoom loupe and multi-angle thumbnail carousel.
  - Category-specific specification accordions (Bag dimensions, shoe heel height, sole materials).
  - Interactive International Size Guide modal (converting US, UK, EU, and cm measurements).
- **Phase Gate (Exit Criteria):**
  - Products render across mobile and desktop with zero visual layout shift (CLS < 0.02).
  - Swatch selection changes variant images and stock indicator instantly.

---

### Phase 3: Multi-Currency Engine & WhatsApp Concierge
- **Goals:** Implement Edge geolocation detection, multi-currency conversion (USD, GBP, AED, CAD), and the one-click WhatsApp concierge ordering system.
- **Key Deliverables:**
  - Next.js Edge Middleware for country header inspection (`x-vercel-ip-country`).
  - Currency switcher dropdown in navigation bar with cookie persistence.
  - Real-time price conversion utility with currency safety buffer percentage.
  - WhatsApp deep-link message generator (`lib/whatsapp/messageGenerator.ts`).
  - WhatsApp order telemetry endpoint (`POST /api/v1/whatsapp-order`) and database logging.
  - Mobile sticky action bar with dual CTAs: **Add to Bag** & **Order on WhatsApp**.
- **Phase Gate (Exit Criteria):**
  - Switching between USD, GBP, AED, and CAD recalculates all storefront prices seamlessly.
  - Clicking "Order on WhatsApp" opens WhatsApp with the exact expected structured order message.
  - WhatsApp button clicks generate verifiable records in `whatsapp_order_intents`.

---

### Phase 4: Shopping Bag, Web Checkout & Payment Integration
- **Goals:** Develop the slide-out cart drawer, international shipping calculation, and secure modular payment gateway processing.
- **Key Deliverables:**
  - Accessible slide-out Cart Drawer with line-item quantity adjusters.
  - Free international shipping progress calculator.
  - Single-page luxury checkout form (email, address, shipping zone rate selection).
  - Modular Payment Gateway Adapter implementation (Lemon Squeezy MoR / Stripe).
  - Secure payment webhook handler (`/api/v1/webhooks/payment`) with signature validation.
  - Real-time stock decrement upon confirmed payment.
- **Phase Gate (Exit Criteria):**
  - Successful end-to-end checkout transaction in test mode.
  - Webhook updates order status to `CONFIRMED` and decrements variant inventory accurately.

---

### Phase 5: Customer Accounts, Wishlist & Order Tracking
- **Goals:** Provide customer authentication, profile management, saved addresses, and live order tracking.
- **Key Deliverables:**
  - Supabase Auth integration with Magic Link and password login.
  - Customer portal showing past orders with item snapshots and printable invoices.
  - Real-time courier tracking integration (DHL / Aramex tracking URL generator).
  - Saved international address book with default shipping/billing selectors.
  - Unified wishlist system (localStorage for guests, Supabase sync for logged-in users).
- **Phase Gate (Exit Criteria):**
  - Customers can log in, view their order history, and track an order via live carrier link.

---

### Phase 6: Admin Operations Dashboard
- **Goals:** Create a secure, intuitive back-office dashboard for catalog management, stock replenishment, and order fulfillment.
- **Key Deliverables:**
  - Admin login protected by Supabase RLS and custom admin role verification.
  - Product manager: Add/edit products, manage variant matrix (SKU, size, color, stock).
  - Low stock notification dashboard with quick inline restock editor.
  - Unified Order Pipeline: Filter by `WEBSITE` vs. `WHATSAPP` orders.
  - Manual WhatsApp Order Conversion tool for customer support staff.
  - International shipping and currency rates configuration panel.
- **Phase Gate (Exit Criteria):**
  - Admin can update product details, mark orders as `SHIPPED` with a tracking number, and convert WhatsApp leads.

---

### Phase 7: QA, Security Hardening, Performance & Launch
- **Goals:** Conduct end-to-end testing, Core Web Vitals audit, security verification, and execute production launch on Vercel.
- **Key Deliverables:**
  - Automated Playwright E2E test suite covering critical paths (Browse $\rightarrow$ Cart $\rightarrow$ Checkout $\rightarrow$ Order Confirmed).
  - Lighthouse performance audit: Achieve LCP < 1.8s, CLS < 0.02, Performance score > 90 on mobile.
  - Penetration testing of Supabase RLS policies to prevent unauthorized data access.
  - Domain setup, SSL provisioning, and Vercel production deployment.
- **Phase Gate (Exit Criteria):**
  - All test suites passing; zero high/critical security vulnerabilities.
  - Formal sign-off on production readiness.

---

## 3. Testing & Quality Assurance Strategy

```
┌─────────────────────────────────────────────────────────────┐
│                 THE LUXURY QUALITY PYRAMID                  │
├─────────────────────────────────────────────────────────────┤
│  Playwright E2E Tests (Checkout, WhatsApp, Switcher flows)  │
│  React Testing Library (Components, Drawers, Modals)        │
│  Vitest / Unit Tests (Currency logic, Message generator)   │
│  TypeScript Strict Checks (Zero `any`, strict null checks)  │
└─────────────────────────────────────────────────────────────┘
```

### 3.1 Unit & Contract Testing (Vitest)
- Test currency conversion math and buffer calculations with edge cases.
- Test WhatsApp message string encoding and formatting across varying attributes.
- Test Zod validation schemas against invalid payloads.

### 3.2 End-to-End (E2E) Testing (Playwright)
- **Suite 1 (Native Web Purchase):** Add handbag to bag $\rightarrow$ enter US shipping address $\rightarrow$ complete test payment $\rightarrow$ verify confirmation page.
- **Suite 2 (WhatsApp Concierge Flow):** Open shoe PDP $\rightarrow$ select size 39 $\rightarrow$ click WhatsApp button $\rightarrow$ verify `wa.me` URL parameters and DB intent record.
- **Suite 3 (Currency & Geo Switching):** Toggle from USD to AED $\rightarrow$ verify all catalog prices update to AED $\rightarrow$ verify cart retains AED currency.
- **Suite 4 (Admin Order Fulfillment):** Admin logs in $\rightarrow$ changes order to `SHIPPED` with tracking number $\rightarrow$ verifies customer view reflects status.

---

## 4. Dependencies & Risk Management Matrix

| Risk Factor | Impact | Mitigation Strategy |
| :--- | :---: | :--- |
| **Payment Gateway Approval Delay** | High | Abstract payment adapter implemented early. Initial launch can utilize Merchant of Record (Lemon Squeezy/Paddle) or direct manual WhatsApp invoice while formal US LLC / Stripe Atlas approval completes. |
| **Intraday Currency Fluctuations** | Medium | Built-in 2.0% safety buffer on all live FX conversions, with automated 24h cron refresh and manual admin override capability. |
| **International Customs & Duty Disputes** | Medium | Clear disclaimers on PDP and checkout detailing import duties per country (USA, UK, UAE, Canada), with option to transition to DDP shipping once volume warrants. |
| **Out-of-Stock Overselling** | High | Atomic database inventory reservations during checkout; instant stock verification in Cart Drawer before checkout initialization. |
