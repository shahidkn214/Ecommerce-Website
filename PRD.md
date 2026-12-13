# Product Requirements Document (PRD.md)
# Luxury International Women's Fashion E-Commerce Platform

> **Document Version:** 1.0.0  
> **Status:** Final Draft for Architecture Review  
> **Target Launch:** Q2 2027  
> **Author:** Senior Product Management & Architecture Team  
> **Related Documents:** [SKILL.md](file:///d:/Website%20ecom/SKILL.md) | [TRD.md](file:///d:/Website%20ecom/TRD.md) | [UI_UX_GUIDELINES.md](file:///d:/Website%20ecom/UI_UX_GUIDELINES.md) | [DATABASE_SCHEMA.md](file:///d:/Website%20ecom/DATABASE_SCHEMA.md) | [FEATURES.md](file:///d:/Website%20ecom/FEATURES.md)

---

## 1. Executive Summary & Vision

### 1.1 Brand & Product Vision
The objective of this project is to launch an elite, direct-to-consumer (D2C) luxury fashion maison online. Specializing exclusively in handcrafted women’s footwear and accessories:
1. **Women's Handbags** (Totes, Crossbody, Shoulder bags, Clutches, Evening Mini bags)
2. **Women's Shoes** (Stilettos, Kitten heels, Pumps, Loafers, Mules)
3. **Women's Sandals** (Slide sandals, Strappy evening sandals, Architectural heels, Espadrilles)

The brand merges European architectural minimalism with master artisan craftsmanship, catering to affluent, style-conscious women across North America, the United Kingdom, and the Middle East.

### 1.2 Core Business Objectives
- **Global Footprint:** Seamlessly capture transactions from four key markets: **United States, United Kingdom, United Arab Emirates, and Canada**.
- **High-Touch Conversion via Dual Checkout:** Bridge modern digital storefront efficiency with personalized luxury concierge service by supporting **direct website checkout** alongside **one-click WhatsApp concierge ordering**.
- **Average Order Value (AOV):** Projected AOV of **$280 - $450 USD** across footwear and handbag lines.
- **Conversion Targets:** Achieve an on-site conversion rate of **1.8% - 2.6%** with an additional **15% - 25%** conversion uplift driven through WhatsApp sales consultations.
- **Mobile-First Luxury:** Deliver an app-like editorial shopping experience on mobile devices, where over 72% of modern luxury traffic originates.

---

## 2. Market & Target Audience Analysis

### 2.1 Geographic Coverage & Localization Profile

| Target Country | Primary Currency | Language | Shopper Behavior & Payment Nuances | Shipping Expectation |
| :--- | :--- | :--- | :--- | :--- |
| **United States (USA)** | USD ($) | US English | Credit Card (Visa/MC/Amex), Apple Pay, high return consciousness. | 3–5 Business Days (Express) |
| **United Kingdom (UK)** | GBP (£) | UK English | Debit/Credit, Apple Pay, VAT-inclusive pricing expectation. | 4–6 Business Days |
| **United Arab Emirates (UAE)** | AED (AED / د.إ) | International English | Very high WhatsApp adoption, preference for high-touch customer consultation, card-on-delivery/online card. | 2–4 Business Days (Air Express) |
| **Canada (CA)** | CAD ($) | International English | Card payments, Interac/Apple Pay, clear duties & customs transparency. | 4–6 Business Days |

### 2.2 Target Customer Personas

#### Persona 1: The Metropolitan Executive ("Elegance in Motion")
- **Demographics:** Age 28–46, based in New York, London, or Toronto. Annual Income $120k+.
- **Behavior:** Values understated luxury ("quiet luxury"), clean silhouettes, Italian leather, and durable hardware. Shops on mobile during commutes or evenings.
- **Needs:** Clear dimension specs, bag strap drop length, heel height in inches and centimeters, fast checkout, effortless tracking.

#### Persona 2: The Gulf Luxury Connoisseur ("High-Touch Bespoke")
- **Demographics:** Age 22–40, based in Dubai, Abu Dhabi, or Sharjah. High disposable income.
- **Behavior:** Prefers immediate conversational assistance, asks for styling advice, video previews, and custom color availability via WhatsApp before finalizing purchase.
- **Needs:** Prominent "Order via WhatsApp" button on every product, instant agent response, delivery timeline confirmation.

#### Persona 3: The Discerning Gift Buyer
- **Demographics:** Age 25–55, buying premium anniversary, birthday, or festive gifts.
- **Needs:** Luxury packaging guarantee, size conversion tables, gift receipts, insured international transit.

---

## 3. Product Catalog & Category Taxonomy

### 3.1 Category 1: Women's Handbags
- **Subcategories:** Tote Bags, Crossbody Bags, Shoulder Bags, Structured Top-Handle, Evening Clutches, Mini Bags.
- **Key Technical Attributes:**
  - Dimensions: Length, Width, Height (in cm and inches).
  - Handle & Strap Drop: Adjustable length ranges.
  - Materials: Full-grain calfskin, pebble leather, suede, vegetable-tanned leather, canvas accents.
  - Hardware: 18k Gold-plated brass, Polished Palladium, Brushed antique gold.
  - Interior: Microfiber suede lining, zippered compartments, magnetic or zipper closure.

### 3.2 Category 2: Women's Shoes
- **Subcategories:** Stiletto Heels, Block Heels, Pointed-Toe Pumps, Loafers, Mules, Slingbacks.
- **Key Technical Attributes:**
  - Heel Height: Kitten (30-50mm), Mid (65-85mm), High (90-110mm).
  - Toe Shape: Pointed, Almond, Soft Square, Round.
  - Sizing Matrix: US (5 to 11), UK (2.5 to 8.5), EU (35 to 42), with foot length in millimeters.
  - Construction: Leather sole, padded memory foam insole, reinforced heel counter.

### 3.3 Category 3: Women's Sandals
- **Subcategories:** Slide Sandals, Strappy Evening Sandals, Platform Sandals, Wedge/Espadrille, Gladiator Straps.
- **Key Technical Attributes:**
  - Fastening: Buckle strap, tie-up ankle wrap, elasticated slip-on.
  - Sole Type: Lightweight leather sole, anti-slip rubber insert, braided jute.
  - Styling Notes: Day-to-evening versatility, resort wear compatibility.

---

## 4. User Journeys & Core Workflows

### Journey 1: Native E-Commerce Discovery to Web Checkout
```mermaid
flowchart LR
    A[Visitor Lands on Homepage] --> B[Geo-Detects US/UK/UAE/CA]
    B --> C[Selects Currency USD/GBP/AED/CAD]
    C --> D[Browses Shop / Filters Handbags]
    D --> E[Opens PDP: Inspects Specs & Gallery]
    E --> F[Selects Color & Size]
    F --> G[Clicks 'Add to Bag']
    G --> H[Reviews Cart Drawer]
    H --> I[Proceeds to Checkout]
    I --> J[Guest or Auth Checkout]
    J --> K[Enters Address & Calculates Shipping]
    K --> L[Completes Payment]
    L --> M[Order Confirmation Page & Email Triggered]
```

### Journey 2: High-Touch VIP WhatsApp Concierge Ordering
```mermaid
flowchart LR
    A[Shopper Browses PDP on Mobile] --> B[Selects Color: 'Espresso' & Size: '39 EU']
    B --> C[Clicks 'Order on WhatsApp' Button]
    C --> D[WhatsApp App Launches Automatically]
    D --> E[Pre-filled Structured Message Loaded]
    E --> F[Customer Sends Message to Business Line]
    F --> G[Brand Sales Concierge Receives Details]
    G --> H[System Records Lead/Pending Intent in Database]
    H --> I[Agent Confirms Inventory, Shipping & Payment Link]
    I --> J[Order Marked as Paid/Confirmed in Admin Dashboard]
```

### Journey 3: Currency & Country Switcher Experience
- User clicks currency badge in the top utility bar or mobile drawer.
- Selects target country (e.g., switches from USA to UAE).
- The store updates:
  1. Base currency active display (from USD to AED).
  2. All product prices recalculate according to exchange rate logic.
  3. Shipping estimates and duty notices update for Dubai/UAE delivery.
  4. URL optionally reflects locale route (e.g., `/ae/shop`).

---

## 5. Functional Requirements

### 5.1 Storefront & Browsing Experience
- **FR-01 (Hero & Editorial Collections):** Cinematic high-fashion hero sections featuring seasonal campaigns, lookbooks, and featured drop highlights.
- **FR-02 (Catalog & Advanced Filtering):**
  - Filter by Category, Color, Size, Heel Height, Material, Availability, and Price Range.
  - Sort by Featured, New Arrivals, Price (Low to High, High to Low), Best Sellers.
  - Dynamic stock status indicator ("Only 2 left in stock" for scarcity messaging).
- **FR-03 (Product Details Page - PDP):**
  - High-resolution zoomable gallery (minimum 4-6 angles per colorway).
  - Swatch-based color selection with instant image gallery updates.
  - Comprehensive international Size Guide modal with interactive measurement tool.
  - Collapsible luxury accordions: "Description & Craftsmanship", "Dimensions & Specifications", "Shipping & Complimentary Returns", "Leather Care Guide".
  - Sticky bottom action bar on mobile with dual CTAs: **Add to Bag** and **Order on WhatsApp**.
- **FR-04 (Wishlist):**
  - Instant toggle (Heart icon) with optimistic UI updates.
  - Stored in localStorage for guests, synchronized to Supabase profile for authenticated users.

### 5.2 The WhatsApp Ordering Engine
- **FR-05 (Pre-filled Message Generation):**
  - Must automatically pull: Product Title, Variant SKU, Color, Size, Formatted Price (in selected currency), Canonical URL, and User Country.
  - Example encoded text:
    ```
    Hello, I would like to order:
    • Product: The Sofia Structured Leather Tote
    • SKU: HB-SOF-BLK-OS
    • Color: Noir / Gold Hardware
    • Size: One Size (32x24x12 cm)
    • Price: $380 USD
    • Link: https://brand.com/us/product/sofia-structured-tote
    Please verify availability and delivery time to United States.
    ```
- **FR-06 (WhatsApp Click Tracking):**
  - System captures a lightweight analytics record (`whatsapp_intents`) with timestamp, IP geo, product ID, selected variant, and currency to measure concierge demand.

### 5.3 Bag & Checkout System
- **FR-07 (Slide-Out Cart Drawer):**
  - Real-time subtotal calculation.
  - Free international shipping progress bar (e.g., "Add $50 more for Free Worldwide Express Delivery").
  - Direct checkout button and one-click "Order Bag via WhatsApp" fallback.
- **FR-08 (Checkout Flow):**
  - Supports both **Guest Checkout** (email + shipping address) and **Customer Account Checkout**.
  - Dynamic shipping rate calculation based on destination country (USA, UK, UAE, Canada).
  - Promotion/Discount code engine supporting percentage, fixed amount, and free shipping rules.

### 5.4 Customer Accounts Portal
- **FR-09 (Authentication):**
  - Supabase Auth supporting Passwordless Magic Link and Secure Email/Password.
  - Profile management: saved delivery addresses (default shipping & billing).
  - Order history with live courier tracking links and downloadable PDF invoices.

### 5.5 Admin Operations Dashboard
- **FR-10 (Product Management):** Add/edit products, manage multiple variant matrix (SKU, size, color, stock, images, price overrides).
- **FR-11 (Inventory Control):** Real-time stock decrement on confirmed checkout, low-stock notifications.
- **FR-12 (Unified Order Management):**
  - Filter by origin: `Website Online Checkout` vs. `WhatsApp Concierge Order`.
  - Manual order creation tool for WhatsApp sales agents (creates order, assigns customer, sends payment link).
  - Order status pipeline: `Pending Payment`, `Confirmed`, `In Production / Packaging`, `Shipped`, `Delivered`, `Cancelled`, `Refunded`.
- **FR-13 (International Settings):** Edit active countries, set base shipping rates, override currency exchange buffers.

---

## 6. Non-Functional Requirements (NFRs)

### 6.1 Performance & Core Web Vitals
- **LCP (Largest Contentful Paint):** < 1.8 seconds on standard 4G mobile.
- **CLS (Cumulative Layout Shift):** < 0.02 (zero jumping elements during image/font hydration).
- **INP (Interaction to Next Paint):** < 100 milliseconds.
- **Asset Optimization:** Next.js `<Image>` optimization with AVIF/WebP formats, responsive `srcset`, and prioritized hero image preloads.

### 6.2 Security, Privacy & Compliance
- **GDPR (UK / EU compliance):** Cookie consent management, right-to-be-forgotten customer data export/purge.
- **CCPA / CPRA (USA / California):** "Do Not Sell My Info" disclosure and data collection transparency.
- **UAE Federal Decree-Law No. 45 (PDPL):** Consumer data processing standards for Middle East operations.
- **PCI DSS Scope Reduction:** Zero raw cardholder data touches application servers; all payments routed via hosted PCI-DSS Level 1 compliant iframes or redirects.

### 6.3 Accessibility & International UX
- Adhere strictly to **WCAG 2.1 Level AA**.
- Minimum color contrast ratio of 4.5:1 for body copy and 3:1 for large display headings.
- Full keyboard navigability across search, modals, variant selectors, and checkout fields.
- Screen-reader accessible ARIA labels on all icon-only buttons (Wishlist, Cart, Search, WhatsApp).

---

## 7. Acceptance Criteria (Sample Core Stories)

### Story 1: WhatsApp Ordering Flow
- **Given** a customer is viewing the "Monaco Evening Stiletto" in Gold, Size 38 EU,
- **When** the customer clicks "Order on WhatsApp",
- **Then** a background telemetry call logs the click in `whatsapp_intents`, and WhatsApp opens with a properly formatted, pre-filled text containing the title, variant, price in the active currency, and link.

### Story 2: International Currency Conversion
- **Given** the base price of a handbag is $300 USD and the AED exchange rate is 3.6725,
- **When** a shopper from Dubai visits the site or toggles the currency to AED,
- **Then** the product card displays the formatted price `AED 1,102` (or the rounded figure per brand policy) without any visual delay or layout shift.

---

## 8. Open Business Decisions Requiring User Approval

The following commercial decisions are flagged as **[PENDING USER APPROVAL]**:
1. **Brand Identity / Name:** Confirmation of official brand name and logo assets.
2. **Dedicated WhatsApp Business Number:** The designated international phone number (with country code) for concierge routing.
3. **Primary Merchant Location & Payment Gateway Legal Entity:** Details of legal entity formation (e.g., US LLC via Stripe Atlas, UK Ltd, UAE freezone entity, or Pakistan Sole Proprietorship via Merchant of Record) to lock down the live payment gateway provider.
4. **International Shipping Logistics Partner:** Contract choice between DHL Express, FedEx Cross-Border, Aramex, or Pakistan Post EMS.
5. **Customs Duties & Taxes Strategy:** Decision whether international prices will be DDP (Delivery Duty Paid - duties included) or DDU (Delivery Duty Unpaid - customer pays import duties upon arrival).
