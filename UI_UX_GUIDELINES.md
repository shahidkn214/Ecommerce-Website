# Luxury Fashion UI/UX Design System & Guidelines (UI_UX_GUIDELINES.md)
# Aesthetic Standards for High-End Women's Footwear & Accessories

> **Document Version:** 1.0.0  
> **Brand Archetype:** Modern Luxury Maison / Editorial Chic  
> **Inspirations:** Celine, The Row, Khaite, Bottega Veneta  
> **Related Documents:** [SKILL.md](file:///d:/Website%20ecom/SKILL.md) | [PRD.md](file:///d:/Website%20ecom/PRD.md) | [FEATURES.md](file:///d:/Website%20ecom/FEATURES.md)

---

## 1. Visual Identity & Design Philosophy

The digital experience must convey the quiet elegance, tactile richness, and poise of an haute couture boutique in Paris, London, or Dubai. Every interaction, typeface, and color transition must exude restraint and architectural precision.

### Key Aesthetic Tenets
1. **Understated Luxury ("Quiet Luxury"):** Avoid cluttered banners, harsh neon badges, or aggressive promotional popups. Let generous whitespace and exquisite product imagery command attention.
2. **Tactile Photography First:** Products (handbags, shoes, sandals) must be showcased with studio lighting that highlights leather grains, hardware sheen, and stitching details.
3. **Harmonious Multi-Currency Presentation:** Price tags should blend seamlessly into the editorial layout, displaying native currency symbols (`$`, `£`, `AED`, `CA$`) without clutter.
4. **Effortless Mobile Experience:** Mobile navigation must feel as smooth as a native iOS app, featuring thumb-friendly interaction zones, smooth slide-out sheets, and sticky dual-action bars.

---

## 2. Color Palette & Token Architecture

The color system utilizes warm neutrals, deep charcoals, and subtle champagne gold accents to establish warmth and high-value perception.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        LUXURY COLOR PALETTE                            │
├────────────────────────────────────────────────────────────────────────┤
│  #0A0A0A        #1A1A1A        #FBFBF9        #F5F3EF        #C5A880   │
│  Deep Onyx     Charcoal Noir   Pure Alabaster  Warm Cashmere Champagne │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Color Tokens Specification

| Token Name | Hex Code | Tailwind Class / CSS Variable | Primary Intended Usage |
| :--- | :--- | :--- | :--- |
| **Onyx Deep** | `#0A0A0A` | `bg-brand-onyx` / `--color-onyx` | Primary CTA buttons, footer background, deep dark accents. |
| **Charcoal Noir** | `#1A1A1A` | `text-brand-charcoal` / `--color-text-main` | Primary editorial headings, high-contrast typography. |
| **Muted Stone** | `#666664` | `text-brand-muted` / `--color-text-muted` | Subtitles, product category breadcrumbs, secondary specs. |
| **Border Gossamer**| `#E8E6E1` | `border-brand-border` / `--color-border` | Hairline product borders, separator lines, input borders. |
| **Pure Alabaster** | `#FBFBF9` | `bg-brand-alabaster` / `--color-bg-main` | Primary site background, clean card backgrounds. |
| **Warm Cashmere** | `#F5F3EF` | `bg-brand-cashmere` / `--color-bg-subtle` | Secondary panels, PDP specifications accordion, cart drawer. |
| **Champagne Gold**| `#C5A880` | `text-brand-gold` / `--color-gold` | Subtle luxury highlights, star ratings, active state dots. |
| **Rich Emerald** | `#265239` | `bg-emerald-900` / `--color-success` | Order confirmed badge, sustainable leather highlight. |
| **WhatsApp Leaf** | `#1F8C4D` | `bg-brand-whatsapp` / `--color-whatsapp` | Refined WhatsApp concierge CTA (darker luxury green). |

---

## 3. Typography Hierarchy & Font Pairing

A dual-typeface system pairing an editorial serif with a high-legibility geometric sans-serif:
- **Display Serif:** `Cormorant Garamond` (Google Font) or `Playfair Display` — Used for collection headers, luxury hero taglines, and product titles.
- **Body & Functional Sans:** `Inter` or `Plus Jakarta Sans` — Used for navigation links, specs, body paragraphs, pricing, and form inputs.

### 3.1 Type Scale & Application

| Hierarchy Level | Font Family | Size (Desktop) | Size (Mobile) | Weight | Letter Spacing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Title (H1)** | Cormorant Garamond | 56px (3.5rem) | 36px (2.25rem) | Regular (400) | `-0.02em` |
| **Section Title (H2)**| Cormorant Garamond | 40px (2.5rem) | 28px (1.75rem) | Light (300) | `0em` |
| **Product Title (H3)**| Cormorant Garamond | 24px (1.5rem) | 20px (1.25rem) | Medium (500) | `+0.01em` |
| **Subheadings & Meta** | Inter / Sans | 12px (0.75rem) | 11px (0.68rem) | SemiBold (600)| `+0.12em` (Uppercase) |
| **Body Paragraph** | Inter / Sans | 15px (0.93rem) | 14px (0.87rem) | Regular (400) | `+0.01em` |
| **Price (PDP & Card)**| Inter / Sans | 18px (1.12rem) | 16px (1.0rem) | Medium (500) | `0em` |
| **Small Specifications**| Inter / Sans | 13px (0.81rem) | 12px (0.75rem) | Regular (400) | `+0.02em` |

---

## 4. Spacing, Grid & Layout Systems

### 4.1 Grid Foundation
- **Standard Baseline:** 8-point geometric scale (`8px`, `16px`, `24px`, `32px`, `48px`, `64px`, `96px`, `128px`).
- **Container Maximum Width:** `1440px` with responsive padding (`px-4` on mobile, `px-8` on tablet, `px-12` on desktop).
- **Product Grid Layouts:**
  - Mobile (<768px): 2 columns (`grid-cols-2 gap-3`).
  - Tablet (768px-1024px): 3 columns (`grid-cols-3 gap-6`).
  - Desktop (>1024px): 4 columns (`grid-cols-4 gap-8`).

### 4.2 Imagery Aspect Ratios
- **Product Photography:** Strict **4:5 aspect ratio** (`aspect-[4/5]`) for all handbags, shoes, and sandals cards.
- **Hero Campaigns:** **16:9** on wide desktop, **3:4 vertical editorial** on mobile devices.
- **Editorial Lookbook Banners:** **21:9 ultra-wide** cinematic crop with centered minimalist overlay.

---

## 5. Core Component Design Specifications

### 5.1 Luxury Product Card
```
┌──────────────────────────────────────┐
│  [Wishlist Heart Icon] (Top-Right)   │
│                                      │
│                                      │
│         4:5 Product Image            │
│    (Hover: Cross-fades to Detail)    │
│                                      │
│                                      │
├──────────────────────────────────────┤
│  CATEGORY (Handbags / Stilettos)     │
│  The Aurelia Structured Tote         │
│  $340 USD                            │
│  [●] [●] [●] (Color Swatch Dots)     │
│                                      │
│  [ QUICK ADD ]  [ WHATSAPP ICON ]    │
└──────────────────────────────────────┘
```
- **Interactions:**
  - Hovering on desktop smoothly cross-fades from the primary studio angle to an alternate editorial/detail angle (250ms ease-out).
  - Subtle floating wishlist heart button with soft beige background.
  - Quick-view or quick-add drawer triggers on clicking "Quick Add".
  - Quick WhatsApp button opens direct pre-filled chat for that specific item.

### 5.2 Product Details Page (PDP) Layout
- **Desktop:** Asymmetric split screen:
  - **Left (60%):** Sticky multi-angle vertical image mosaic or smooth horizontal carousel with high-resolution magnifying loupe.
  - **Right (40%):** Sticky product details panel featuring:
    1. Breadcrumb navigation (`Home > Handbags > Leather Totes`).
    2. Product Title in elegant serif, accompanied by Base/Active Currency Price.
    3. Country duty/tax notice: *"Complimentary express delivery to United States on orders over $300"*.
    4. Swatch color picker with active ring border.
    5. Size selection pills with integrated **"Size Guide & International Conversions"** modal link.
    6. Dual Action Bar:
       - **Primary Button (Onyx Black, full width):** `Add to Bag`
       - **Secondary Concierge Button (Refined Green/Onyx with WhatsApp logo):** `Order on WhatsApp`
    7. Collapsible luxury accordions:
       - *The Craftsmanship & Details* (Leather grain, hardware plating, country of origin).
       - *Dimensions & Fit* (Exact measurements in cm and inches).
       - *Complimentary Shipping & Returns* (Specific to selected country).
       - *Care & Preservation* (Conditioning, storage advice).

### 5.3 Dedicated WhatsApp Concierge Component
The WhatsApp button must maintain a high-end luxury feel rather than a cheap support widget:
- **Button Styling:** Rich Charcoal/Onyx background with fine Champagne Gold border, displaying the official WhatsApp SVG emblem in matte white or subtle emerald green.
- **Copy Options:**
  - `"Order on WhatsApp (Instant Concierge)"`
  - `"Inquire via WhatsApp"`
- **Hover Micro-interaction:** Subtle lift (`translate-y-[-1px]`) and a soft champagne glow (`shadow-[0_4px_20px_rgba(197,168,128,0.15)]`).

### 5.4 Slide-Out Cart Drawer
- Smooth overlay backdrop with slight blur (`backdrop-blur-sm bg-black/40`).
- Slides in from right over 300ms (`cubic-bezier(0.16, 1, 0.3, 1)`).
- Visual progress meter indicating distance to **Free International Express Shipping**.
- Item rows showing thumbnail, title, selected size/color, quantity adjuster, and individual price in active currency.
- Bottom actions:
  - `Checkout Now` (Proceeds to native web checkout).
  - `Order Bag via WhatsApp` (Generates a combined WhatsApp order message with all cart items).

---

## 6. Motion, Transitions & Micro-Interactions

| Interaction | Duration | Easing Function | Implementation Description |
| :--- | :--- | :--- | :--- |
| **Image Hover Zoom** | 350ms | `cubic-bezier(0.25, 1, 0.5, 1)` | Subtle image scale from `1.0` to `1.03` inside an `overflow-hidden` container. |
| **Drawer / Modal Open**| 300ms | `cubic-bezier(0.16, 1, 0.3, 1)` | Slide from right or fade/scale from `0.98` to `1.0`. |
| **Accordion Expand** | 200ms | `ease-out` | Smooth height transition with chevron rotating 180 degrees. |
| **Button Click / Tap** | 100ms | `ease-in-out` | Micro scale down (`scale-98`) for tactile physical feedback. |
| **Page Transitions** | 200ms | `ease-out` | Clean opacity cross-fade between route segments. |

---

## 7. Accessibility (WCAG 2.1 AA Standards)

1. **Color Contrast:**
   - Body copy (`#1A1A1A`) on Alabaster (`#FBFBF9`): Contrast ratio > **14:1** (Exceeds AAA requirements).
   - Muted text (`#666664`) on Alabaster (`#FBFBF9`): Contrast ratio > **5.2:1** (Exceeds AA requirements).
2. **Keyboard Focus States:**
   - Interactive elements exhibit a distinct 2px focus ring in Champagne Gold (`outline-offset-2 outline-[#C5A880]`).
3. **Screen Readers & ARIA:**
   - All icon buttons (Cart trigger, Search toggle, Wishlist heart, WhatsApp launcher) must carry explicit `aria-label` attributes.
   - Dynamic currency selector includes `aria-haspopup="listbox"` and `aria-expanded`.
4. **Touch Targets:**
   - All interactive controls on mobile have a minimum tappable target area of **44px $\times$ 44px**.
