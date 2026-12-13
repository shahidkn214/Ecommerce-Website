# Comprehensive Feature Specification & Acceptance Matrix (FEATURES.md)
# Luxury Fashion E-Commerce: Handbags, Shoes & Sandals

> **Document Version:** 1.0.0  
> **Target Release:** MVP Launch  
> **Status:** Approved Baseline  
> **Related Documents:** [PRD.md](file:///d:/Website%20ecom/PRD.md) | [TRD.md](file:///d:/Website%20ecom/TRD.md) | [UI_UX_GUIDELINES.md](file:///d:/Website%20ecom/UI_UX_GUIDELINES.md) | [DATABASE_SCHEMA.md](file:///d:/Website%20ecom/DATABASE_SCHEMA.md)

---

## 1. Feature Priority Legend
- **P0 (Must Have - MVP Blocker):** Core capabilities essential for brand launch, browsing, currency conversion, checkout, and WhatsApp concierge.
- **P1 (High Priority - Fast Follow):** High-impact additions that elevate conversion, guest retention, and operational efficiency.
- **P2 (Delight / Post-MVP):** Advanced personalization, lookbooks, bespoke inquiries, and multi-warehouse logistics.

---

## 2. Storefront, Editorial & Navigation

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **ST-01** | **P0** | Global Layout | Luxury Editorial Header with Top Announcement Bar | Sticky header with subtle border, country/currency selector, category links (Handbags, Shoes, Sandals), search trigger, wishlist counter, and bag trigger. |
| **ST-02** | **P0** | Navigation | Multi-level Category Drawer for Mobile & Desktop | Categorized dropdowns: Handbags (Totes, Crossbody, Shoulder, Clutches), Shoes (Stilettos, Pumps, Loafers, Mules), Sandals (Slides, Strappy, Espadrilles). |
| **ST-03** | **P0** | Editorial | Full-Width Cinematic Hero Banner | High-resolution image/video background with understated serif typography, primary CTA ("Explore Handbags"), and zero layout shift on hydration. |
| **ST-04** | **P1** | Editorial | Curated Lookbook & Campaign Grid | Asymmetrical fashion grid featuring editorial shots with interactive product hotspot pins linking directly to the respective PDP. |
| **ST-05** | **P0** | Global Layout | Luxury Minimalist Footer | Newsletter capture form with instant validation, country compliance badges, shipping/returns policies, WhatsApp concierge link, and legal copyright. |

---

## 3. Product Catalog, Filtering & Search

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **CAT-01**| **P0** | Catalog | Category Product Grid (PLP) | 4-column desktop, 2-column mobile layout. Displays 4:5 aspect ratio images, title, active currency price, color swatches, and quick action buttons. |
| **CAT-02**| **P0** | Catalog | Multi-Faceted Filter Drawer | Filter by Color (swatches), Category, Heel Height (Kitten, Mid, High), Material (Calfskin, Suede), Size (EU/US/UK), and Price Range. |
| **CAT-03**| **P0** | Catalog | Dynamic Sorting | Sort products by: Featured, Newest First, Price: Low to High, Price: High to Low. Works instantly via URL query parameters without full-page reload. |
| **CAT-04**| **P1** | Search | Instant Predictive Search Modal | Typing 2+ characters opens a clean slide-over displaying live product suggestions with thumbnails, categories, and direct product links. |
| **CAT-05**| **P0** | Catalog | Scarcity & Availability Badges | Visual indicator on cards when stock is low (e.g., "Only 2 pairs remaining") or "Sold Out" badge with disabled click. |

---

## 4. Product Details Page (PDP) & Rich Attributes

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **PDP-01**| **P0** | Media | High-Resolution Image Loupe & Gallery | Vertical thumbnail strip + primary image view. Hover enables 2x loupe on desktop; pinch-to-zoom on mobile. Minimum 4 angles per colorway. |
| **PDP-02**| **P0** | Variants | Swatch-Driven Color & Size Selector | Selecting a color swatch updates the SKU, price, stock availability, and image gallery instantaneously. Sizes grey out when stock is 0. |
| **PDP-03**| **P0** | Sizing | Interactive International Size Conversion Modal | Converts shoe/sandal sizes across US, UK, EU, and foot length in cm/inches with visual measurement instructions. |
| **PDP-04**| **P0** | Specifications| Category-Specific Specifications Accordions | Handbags display Length x Width x Height, strap drop, and closure type. Shoes display heel height in mm and sole construction. |
| **PDP-05**| **P0** | Conversion | Dual Sticky Action Bar (Mobile & Desktop) | Fixed bottom bar on mobile with two distinct CTAs: **Add to Bag** (Black button) and **Order on WhatsApp** (Champagne/Green luxury button). |
| **PDP-06**| **P1** | Merchandising| "Complete the Look" Cross-Sell Carousel | Curated pairings (e.g., matching leather handbag with evening stiletto in the same leather tone). |

---

## 5. WhatsApp Concierge Ordering System

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **WA-01** | **P0** | WhatsApp | One-Click PDP Order via WhatsApp Button | Launches `wa.me` with a formatted message containing product name, variant SKU, selected size, color, active currency price, and canonical link. |
| **WA-02** | **P0** | WhatsApp | Full Bag WhatsApp Order from Cart Drawer | Clicking "Order Entire Bag on WhatsApp" encodes all line items in the cart into a single structured concierge inquiry. |
| **WA-03** | **P0** | Telemetry | WhatsApp Click & Lead Tracking | Every click triggers an async POST to `/api/v1/whatsapp-order` logging timestamp, country, product ID, and variant in Supabase. |
| **WA-04** | **P1** | Concierge | Floating Global VIP WhatsApp Badge | Unobtrusive floating concierge trigger in bottom corner with tool-tip: *"Have questions about fit or express delivery? Speak with our stylist."* |

---

## 6. Multi-Currency, Geolocation & International Localization

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **CUR-01**| **P0** | Currency | Auto Geo-Detection with Manual Switcher | Edge middleware reads country headers (`US`, `GB`, `AE`, `CA`). Sets active currency (`USD`, `GBP`, `AED`, `CAD`). Persists via cookie. |
| **CUR-02**| **P0** | Currency | Dynamic Real-Time Price Recalculation | Displays clean rounded prices in the active currency across all cards, PDP, cart, and checkout using active exchange rates + buffer. |
| **CUR-03**| **P0** | Localization | International Shipping Threshold Banner | Dynamic announcement bar: *"Complimentary express delivery to [Country Name] on orders over [Converted Threshold]"*. |
| **CUR-04**| **P1** | Currency | Automated Daily Exchange Rate Sync | Edge cron job syncs rates with ExchangeRate-API every 24 hours, updating `currency_rates` table. |

---

## 7. Shopping Bag & Slide-Out Cart Drawer

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **CRT-01**| **P0** | Cart | Slide-Out Backdrop Cart Drawer | Opens smoothly from right on adding an item. Displays thumbnail, title, chosen size, color, quantity adjusters, and price. |
| **CRT-02**| **P0** | Cart | Free International Shipping Progress Bar | Visual bar recalculates dynamically as items are added/removed showing remaining amount needed for free express shipping. |
| **CRT-03**| **P0** | Cart | Optimistic Line-Item Updates | Quantity changes (+ / -) and item removals reflect instantly in UI with background server sync. |
| **CRT-04**| **P1** | Cart | Promotional Code / Coupon Entry | Validates coupon code in real-time, displays discount deductions, and checks minimum order requirements. |

---

## 8. International Web Checkout & Orders

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **CHK-01**| **P0** | Checkout | Frictionless Guest & Customer Checkout | Single-page or clean multi-step checkout. Collects email, phone, shipping address, and billing address. |
| **CHK-02**| **P0** | Checkout | Destination-Based Shipping Rate Engine | Automatically selects express carrier rate for USA, UK, UAE, or Canada; waives fee if order total exceeds free shipping threshold. |
| **CHK-03**| **P0** | Checkout | Modular Payment Gateway Integration | Adapter-based payment handling (MoR Lemon Squeezy / Stripe / 2Checkout). Secure card entry via hosted fields. |
| **CHK-04**| **P0** | Orders | Real-Time Stock Decrement & Reservation | Decrements variant `stock_quantity` upon verified payment webhook. Rejects checkout if item is out of stock. |
| **CHK-05**| **P0** | Orders | Luxury Order Confirmation Page & Email | Displays order number, breakdown in customer currency, carrier delivery timeline, and triggers confirmation email. |

---

## 9. Customer Accounts, Order Tracking & Wishlist

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **ACC-01**| **P0** | Auth | Magic Link & Password Authentication | Powered by Supabase Auth. Fast, passwordless login with high deliverability. |
| **ACC-02**| **P0** | Portal | Customer Order History & Live Tracking | Lists past orders, item photos, invoice download, and clickable DHL/FedEx/Aramex live tracking URLs. |
| **ACC-03**| **P1** | Portal | Saved International Address Book | Save multiple shipping addresses with default billing/shipping toggles for 1-click checkout. |
| **ACC-04**| **P0** | Wishlist | Unified Wishlist System | Guest wishlist stored in localStorage; auto-merges with customer database record upon account login. |

---

## 10. Admin Operations Dashboard

| Feature ID | Priority | Module | Feature Description | Acceptance Criteria |
| :--- | :---: | :--- | :--- | :--- |
| **ADM-01**| **P0** | Catalog | Product & Variant Matrix Manager | Form to create/edit products, upload multi-angle WebP images, set prices, and configure size/color inventory variants. |
| **ADM-02**| **P0** | Inventory| Low Stock & Restock Dashboard | Filterable table showing variants below `low_stock_threshold`. Quick-edit inline stock quantity adjuster. |
| **ADM-03**| **P0** | Orders | Unified Order Fulfillment Pipeline | Filter orders by `WEBSITE` vs. `WHATSAPP`. Transition statuses (`In Production` -> `Shipped`). Add tracking numbers. |
| **ADM-04**| **P0** | Orders | Manual WhatsApp Order Generator | Admin can manually create an order for a customer from a WhatsApp chat, generate an invoice, and send a payment link. |
| **ADM-05**| **P1** | Telemetry| WhatsApp Leads & Conversion Monitor | Logs all inbound WhatsApp button clicks, showing converted vs. abandoned leads with export to CSV. |
| **ADM-06**| **P1** | Settings | International Rates & Shipping Editor | UI to adjust shipping zones, express flat rates, free shipping thresholds, and currency safety buffer percentages. |
| **ADM-07**| **P1** | Marketing| Coupon & Discount Code Creator | Create percentage, fixed-amount, or free-shipping vouchers with expiration dates and maximum usage caps. |
