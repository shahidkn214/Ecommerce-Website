# Technical Requirements Document (TRD.md)
# High-Performance Architecture for Luxury Fashion E-Commerce

> **Document Version:** 1.0.0  
> **Status:** Architecture Baseline  
> **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS + Supabase  
> **Related Documents:** [SKILL.md](file:///d:/Website%20ecom/SKILL.md) | [PRD.md](file:///d:/Website%20ecom/PRD.md) | [DATABASE_SCHEMA.md](file:///d:/Website%20ecom/DATABASE_SCHEMA.md) | [API_DOCUMENTATION.md](file:///d:/Website%20ecom/API_DOCUMENTATION.md)

---

## 1. System Architecture Overview

The system utilizes a modern, server-first Jamstack/Edge architecture combining **Next.js App Router** running on **Vercel** with a managed **Supabase PostgreSQL** backend, offering sub-second page delivery across North America, the UK, and the GCC region.

### 1.1 Architecture Topology
```mermaid
flowchart TD
    subgraph ClientLayer["Edge & Client Tier"]
        Browser[Customer Browser / Mobile Web]
        VercelEdge[Vercel Edge Network / Geo-Detection CDN]
    end

    subgraph AppLayer["Next.js Application Layer (Vercel)"]
        RSC[React Server Components - SSR/SSG]
        RouteHandlers[API Route Handlers - /api/v1/*]
        ServerActions[Server Actions - /actions/*]
        Middleware[Next.js Middleware - Geo & Currency Detector]
    end

    subgraph ServiceLayer["Third-Party Integrations"]
        WhatsAppAPI[WhatsApp Web / App Deep-link]
        PaymentGateway[Modular Payment Gateway Adapter]
        ShippingCarrier[Carrier API / DHL Express / Aramex]
        FxProvider[ExchangeRate-API / OpenExchangeRates]
    end

    subgraph DataLayer["Supabase Platform (AWS eu-west or us-east)"]
        PostgreSQL[(PostgreSQL 15+ DB)]
        RLS[Row Level Security Engine]
        AuthService[Supabase Auth - JWT]
        StorageBucket[Supabase Storage - WebP/AVIF Images]
    end

    Browser -->|HTTPS Request| VercelEdge
    VercelEdge --> Middleware
    Middleware --> RSC
    RSC -->|Prerendered UI| Browser
    Browser -->|Client Actions / Checkout| RouteHandlers & ServerActions
    RouteHandlers --> PaymentGateway
    RouteHandlers --> ShippingCarrier
    RouteHandlers & ServerActions -->|Pooled Supabase Client| PostgreSQL
    PostgreSQL --- RLS
    Browser -->|Direct Image Fetch| StorageBucket
    Browser -->|One-Click WhatsApp Order| WhatsAppAPI
```

---

## 2. Technology Stack & Runtime Configuration

| Component | Selected Technology | Version / Standard | Architectural Rationale |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js App Router | 15.x / React 19 | Hybrid SSR/Static generation, optimal Core Web Vitals, native streaming. |
| **Language** | TypeScript | 5.5+ | Complete end-to-end type safety from DB queries to UI props. |
| **Styling** | Tailwind CSS | 3.4+ / 4.x | Zero-runtime CSS, precision design tokens, design-system scalability. |
| **Database** | Supabase (PostgreSQL) | PostgreSQL 15+ | Relational integrity, built-in RLS, JSONB support for variant attributes. |
| **Authentication** | Supabase Auth | Gotrue JWT | Secure session tokens, guest session linking, minimal maintenance. |
| **Object Storage** | Supabase Storage | S3-compatible | Encrypted media buckets with CDN caching for luxury product imagery. |
| **Validation** | Zod | 3.23+ | Runtime schema validation for forms, APIs, and environment variables. |
| **UI Primitives** | Radix UI / Lucide React | Modern unstyled | Fully accessible (WAI-ARIA) base components customized for luxury styling. |
| **Deployment** | Vercel | Global Edge | Global serverless edge caching, automatic branch previews, geo-headers. |

---

## 3. International Commerce & Multi-Currency Engine

### 3.1 Currency Strategy
- **Master Ledger Base Currency:** `USD` ($). All base product pricing, cost of goods, and discount structures are stored strictly in USD cents/integers in the database to prevent floating-point discrepancies.
- **Supported Display Currencies:**
  - `USD`: United States Dollar (Symbol: `$`, Code: `USD`)
  - `GBP`: British Pound Sterling (Symbol: `£`, Code: `GBP`)
  - `AED`: United Arab Emirates Dirham (Symbol: `AED`, Code: `AED`)
  - `CAD`: Canadian Dollar (Symbol: `CA$`, Code: `CAD`)

### 3.2 Dynamic Exchange Rate Architecture
- Exchange rates are stored in a dedicated `currency_rates` table in PostgreSQL.
- A scheduled Edge Cron Job (`/api/v1/cron/sync-fx`) polls a reliable FX provider (e.g., ExchangeRate-API or Open Exchange Rates) once every 24 hours.
- **Conversion Formula:**
  $$\text{Target Price} = \text{roundToPsychologicalPrice}\left(\text{Base Price (USD)} \times \text{Rate} \times (1 + \text{Safety Buffer Margin})\right)$$
  - *Safety Buffer Margin:* 1.5% to 2.5% buffer to absorb intraday currency market fluctuations.
  - *Psychological Rounding:* Clean luxury price formatting (e.g., rounding to nearest whole integer in AED or `.00` in USD/GBP/CAD).

### 3.3 Geolocation & Country Routing
- Next.js Edge Middleware inspects incoming Vercel headers (`x-vercel-ip-country` or `cf-ipcountry`).
- Default mapping:
  - `US` $\rightarrow$ Target Country: `USA`, Default Currency: `USD`
  - `GB` $\rightarrow$ Target Country: `UK`, Default Currency: `GBP`
  - `AE` $\rightarrow$ Target Country: `UAE`, Default Currency: `AED`
  - `CA` $\rightarrow$ Target Country: `Canada`, Default Currency: `CAD`
  - All other regions $\rightarrow$ Fallback: `USA` / `USD`
- User selections are persisted in an HTTP-only cookie (`store_country` and `store_currency`), allowing persistent manual overrides.

---

## 4. Payment Gateway Strategy & Merchant Feasibility Analysis

### 4.1 Reality for Pakistan-Based International E-Commerce
Operating an international e-commerce store targeting the USA, UK, UAE, and Canada from Pakistan requires navigating cross-border payment acceptance restrictions:
- Standard Stripe and PayPal accounts cannot be opened directly using a standard Pakistan-domiciled bank account or business registration.
- Relying on unauthorized workarounds leads to account freezing and loss of funds.

### 4.2 Approved Merchant Architectural Paths

#### Option A (Recommended): Merchant of Record (MoR) — Lemon Squeezy / Paddle
- **How it Works:** The MoR acts as the legal reseller of the goods. They handle all international credit card processing (Visa, Mastercard, Amex), Apple Pay, Google Pay, global sales tax/VAT compliance, and chargebacks.
- **Payout:** MoR pays out net funds directly to the merchant's **Payoneer** or direct international SWIFT wire account in Pakistan.
- **Feasibility:** Fully legal, supported in Pakistan without foreign company formation.

#### Option B: Foreign Entity Formation — Stripe Atlas (US LLC) or UK Ltd
- **How it Works:** Form a US single-member LLC via Stripe Atlas or UK Ltd company via 1st Formations. Open a digital business bank account via **Mercury Bank** or **Wise Business**.
- **Payment Processing:** Full native Stripe integration with Apple Pay, Google Pay, and localized checkout experiences.
- **Feasibility:** Highest brand credibility, lower transaction fees (2.9% + $0.30 vs. 5% on MoR), but requires annual corporate filing and franchise tax compliance.

#### Option C: 2Checkout (Verifone) or Payoneer Checkout
- **How it Works:** 2Checkout historically approves Pakistan-registered business entities for global physical goods e-commerce with direct card processing.
- **Feasibility:** Viable alternative for card payments, though API and UX customization is less seamless than Stripe or modern MoRs.

### 4.3 Modular Payment Adapter Interface
To ensure zero vendor lock-in, the application implements an abstract `PaymentGatewayAdapter`:
```typescript
export interface PaymentIntentPayload {
  orderId: string;
  amount: number; // in smallest currency unit (e.g. cents)
  currency: 'USD' | 'GBP' | 'AED' | 'CAD';
  customerEmail: string;
  customerName: string;
  shippingAddress: AddressPayload;
}

export interface PaymentGatewayAdapter {
  createPaymentSession(payload: PaymentIntentPayload): Promise<{
    sessionId: string;
    checkoutUrl?: string;
    clientSecret?: string;
  }>;
  verifyWebhook(req: Request): Promise<{
    verified: boolean;
    orderId: string;
    status: 'PAID' | 'FAILED';
  }>;
}
```

---

## 5. WhatsApp Concierge Ordering Technical Architecture

### 5.1 Deep-Link Engineering & Formatting
The WhatsApp ordering mechanism generates a secure, URI-encoded URL connecting the shopper to the verified brand concierge line:
```
https://wa.me/{WHATSAPP_BUSINESS_NUMBER}?text={ENCODED_PAYLOAD}
```

#### Message Structure Blueprint
```typescript
export function generateWhatsAppOrderMessage({
  productName,
  sku,
  category,
  selectedColor,
  selectedSize,
  price,
  currency,
  canonicalUrl,
  targetCountry,
}: WhatsAppMessageParams): string {
  const lines = [
    `*NEW LUXURY ORDER INQUIRY*`,
    `──────────────────────────`,
    `• *Product:* ${productName}`,
    `• *SKU:* ${sku}`,
    `• *Category:* ${category}`,
    `• *Selected Color:* ${selectedColor}`,
    `• *Selected Size:* ${selectedSize}`,
    `• *Price:* ${currency} ${price.toFixed(2)}`,
    `• *Destination Country:* ${targetCountry}`,
    `• *Product URL:* ${canonicalUrl}`,
    `──────────────────────────`,
    `Please confirm product availability and express delivery timeline.`,
  ];
  return encodeURIComponent(lines.join('\n'));
}
```

### 5.2 Intent Telemetry & Conversion Pipeline
1. When the customer clicks "Order on WhatsApp", a lightweight beacon or async fetch hits `/api/v1/whatsapp-order`.
2. A record is inserted into `whatsapp_order_intents` with:
   - `product_id`, `variant_id`, `currency`, `price`, `country`, `ip_address`, `user_agent`, `status: 'CLICKED'`.
3. Admin dashboard highlights unfulfilled WhatsApp intents, allowing sales associates to cross-reference incoming chat inquiries with recent web clicks.

---

## 6. International Shipping & Logistics Architecture

### 6.1 Carrier Model
- **Primary International Carriers:** DHL Express, FedEx International Priority, or Aramex (vital for UAE/GCC delivery).
- **Fallback / Economy Partner:** Pakistan Post International EMS (for cost-sensitive deliveries).

### 6.2 Shipping Calculation Logic
- Base shipping rate matrix stored in `shipping_zones` table:
  - **Zone 1 (USA & Canada):** Flat express fee (e.g., $35 USD) or complimentary above threshold (e.g., Free over $300 USD).
  - **Zone 2 (United Kingdom):** Flat express fee (e.g., £28 GBP) or free above £250.
  - **Zone 3 (UAE & GCC):** Flat air express fee (e.g., AED 95) or free above AED 1,000.
- Dimension weight calculation formula:
  $$\text{Volumetric Weight (kg)} = \frac{\text{Length (cm)} \times \text{Width (cm)} \times \text{Height (cm)}}{5000}$$

---

## 7. Security, Performance & Scalability Specifications

### 7.1 Security Architecture
- **Supabase Row Level Security (RLS):** Every single database table has RLS enabled with strict policies separating public read, authenticated user mutations, and service-role-only operations.
- **Content Security Policy (CSP):** Strict CSP headers configured in `next.config.js` preventing script injection and iframe hijacking.
- **Rate Limiting:** Edge-level rate limiting using Upstash Redis or Vercel Edge Middleware on all public mutation endpoints (`/api/v1/checkout`, `/api/v1/whatsapp-order`, `/api/v1/contact`).

### 7.2 Performance & Caching Strategy
- **Static Site Generation (SSG) with ISR:** Product catalog and editorial landing pages prerendered at build time with `revalidate = 3600` (1 hour) or on-demand cache tagging (`revalidateTag('products')`).
- **Dynamic Segment Isolation:** Interactive items (Cart, Wishlist, WhatsApp triggers) rendered as client micro-components within server-rendered shells to ensure 0 layout shift.
- **Image Optimization:** Automated delivery of WebP/AVIF images via Next.js Image Optimization service with explicit `width`, `height`, and `sizes` attributes.
