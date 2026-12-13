# API Documentation & Contracts Specification (API_DOCUMENTATION.md)
# REST Route Handlers for Luxury E-Commerce Platform

> **Document Version:** 1.0.0  
> **Base URL:** `/api/v1`  
> **Format:** JSON (UTF-8)  
> **Authentication:** Bearer JWT (Supabase Auth) for protected routes; API Key / Secret for webhooks & cron jobs.  
> **Related Documents:** [TRD.md](file:///d:/Website%20ecom/TRD.md) | [DATABASE_SCHEMA.md](file:///d:/Website%20ecom/DATABASE_SCHEMA.md) | [SKILL.md](file:///d:/Website%20ecom/SKILL.md)

---

## 1. Standard Response Formats & Error Protocol

All API responses strictly adhere to a predictable envelope.

### 1.1 Success Response Envelope
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2027-04-15T12:00:00.000Z",
    "requestId": "req_01h8a9bcdef...",
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 48,
      "totalPages": 3
    }
  }
}
```

### 1.2 Error Response Envelope
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Requested quantity for variant 'HB-SOF-BLK-OS' is not available.",
    "details": [
      {
        "field": "quantity",
        "issue": "Only 1 item remaining in stock"
      }
    ]
  }
}
```

### 1.3 Standard Error Codes Table

| Code | HTTP Status | Meaning |
| :--- | :---: | :--- |
| `VALIDATION_ERROR` | 422 | Request body failed Zod schema parsing. |
| `UNAUTHORIZED` | 401 | Missing or invalid Bearer authentication token. |
| `FORBIDDEN` | 403 | User role lacks administrative privileges. |
| `NOT_FOUND` | 404 | Target resource (product, order, variant) does not exist. |
| `INSUFFICIENT_STOCK`| 409 | Selected variant inventory is lower than requested quantity. |
| `CURRENCY_NOT_SUPPORTED` | 400 | Currency is not in allowed list (`USD`, `GBP`, `AED`, `CAD`). |
| `PAYMENT_GATEWAY_ERROR` | 502 | Upstream failure communicating with payment processor. |
| `INTERNAL_ERROR` | 500 | Unexpected server-side fault. |

---

## 2. Public Catalog & Storefront Endpoints

### 2.0 Get Categories (Catalog Taxonomy)
- **Endpoint:** `GET /api/v1/categories`
- **Access:** Public
- **Description:** Retrieves all active product categories sorted by `display_order` ascending, hierarchically structured with nested subcategories (children) if parent-child relationships exist.

#### Response Example (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "2c6f1a8b-4a5e-4c7b-91d8-3e4f5a6b7c8d",
      "name": "Handbags",
      "slug": "handbags",
      "description": "Structured totes, crossbody silhouettes, and evening clutches.",
      "parentId": null,
      "displayOrder": 1,
      "bannerImageUrl": "https://cdn.brand.com/categories/handbags-banner.webp",
      "isActive": true,
      "children": []
    },
    {
      "id": "3d7a2b9c-5b6f-4d8c-82e9-4f5a6b7c8d9e",
      "name": "Shoes",
      "slug": "shoes",
      "description": "Architectural stilettos, refined slingback pumps, and tailored loafers.",
      "parentId": null,
      "displayOrder": 2,
      "bannerImageUrl": "https://cdn.brand.com/categories/shoes-banner.webp",
      "isActive": true,
      "children": []
    },
    {
      "id": "4e8b3c0d-6c7a-4e9d-93fa-5a6b7c8d9e0f",
      "name": "Sandals",
      "slug": "sandals",
      "description": "Minimalist slide sandals, strappy evening designs, and espadrilles.",
      "parentId": null,
      "displayOrder": 3,
      "bannerImageUrl": "https://cdn.brand.com/categories/sandals-banner.webp",
      "isActive": true,
      "children": []
    }
  ],
  "meta": {
    "timestamp": "2027-04-15T12:00:00.000Z",
    "totalCategories": 3
  }
}
```

---

### 2.1 Get Products (Catalog & Filtering)
- **Endpoint:** `GET /api/v1/products`
- **Access:** Public
- **Query Parameters:**
  - `category` (optional, string): Slug of category (e.g., `handbags`, `shoes`, `sandals`).
  - `search` (optional, string): Text query matched against product title.
  - `sort` (optional, string): `newest` | `price_asc` | `price_desc`.
  - `page` (optional, integer, default `1`).
  - `pageSize` (optional, integer, default `12`, max `50`).

#### Response Example (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "7b39a31a-e991-4cfa-89df-1d6e8b7c2a11",
      "title": "The Sofia Structured Leather Tote",
      "slug": "the-sofia-structured-leather-tote",
      "category": { "name": "Handbags", "slug": "handbags" },
      "basePriceUsd": 380.00,
      "primaryMaterial": "Full-grain Italian Calfskin",
      "colors": [
        { "name": "Noir", "hex": "#0A0A0A" },
        { "name": "Cognac", "hex": "#8B4513" }
      ],
      "primaryImage": "https://cdn.brand.com/products/sofia-tote-noir-1.webp",
      "isAvailable": true
    }
  ],
  "meta": {
    "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 }
  }
}
```

---

### 2.2 Get Product Details by Slug
- **Endpoint:** `GET /api/v1/products/[slug]`
- **Access:** Public
- **Description:** Retrieves comprehensive product details, parent category info, technical specifications, display-ordered images, and variant inventory metrics by unique product slug. Only active products within active categories are accessible.

#### Response Example (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "7b39a31a-e991-4cfa-89df-1d6e8b7c2a11",
    "title": "The Sofia Structured Leather Tote",
    "slug": "the-sofia-structured-leather-tote",
    "shortDescription": "Timeless architectural leather tote tailored with fine precision.",
    "description": "Crafted from fine calfskin with 18k polished gold-finish hardware.",
    "basePriceUsd": 380.00,
    "compareAtPriceUsd": 420.00,
    "primaryMaterial": "Full-grain Italian Calfskin",
    "hardwareFinish": "18k Polished Gold Plating",
    "countryOfOrigin": "Italy",
    "careInstructions": "Condition with natural beeswax leather cream every 6 months. Store in provided dust bag.",
    "isFeatured": true,
    "isAvailable": true,
    "category": {
      "id": "2c6f1a8b-4a5e-4c7b-91d8-3e4f5a6b7c8d",
      "name": "Handbags",
      "slug": "handbags",
      "description": "Structured totes, crossbody silhouettes, and evening clutches."
    },
    "attributes": {
      "dimensionLengthCm": 34.0,
      "dimensionWidthCm": 14.0,
      "dimensionHeightCm": 26.0,
      "strapDropCm": 48.0,
      "handleDropCm": 14.0,
      "closureType": "Two-way Raccagni Zipper",
      "compartmentsCount": 3,
      "heelHeightMm": null,
      "toeStyle": null,
      "insoleMaterial": null,
      "soleConstruction": null,
      "extraAttributes": {}
    },
    "variants": [
      {
        "id": "1e2f3a4b-5c6d-7e8f-9a0b-1c2d3e4f5a6b",
        "sku": "HB-SOF-BLK-OS",
        "colorName": "Noir Black",
        "colorHex": "#0A0A0A",
        "sizeValue": "One Size",
        "sizeSystem": "EU",
        "stockQuantity": 8,
        "isAvailable": true,
        "isPurchasable": true,
        "priceOverrideUsd": null,
        "effectivePriceUsd": 380.00
      }
    ],
    "images": [
      {
        "id": "5f6a7b8c-9d0e-1f2a-3b4c-5d6e7f8a9b0c",
        "url": "https://cdn.brand.com/products/sofia-tote-noir-1.webp",
        "altText": "Front view of Sofia Leather Tote in Noir",
        "isPrimary": true,
        "displayOrder": 0,
        "variantId": "1e2f3a4b-5c6d-7e8f-9a0b-1c2d3e4f5a6b"
      }
    ],
    "createdAt": "2027-04-15T12:00:00.000Z",
    "updatedAt": "2027-04-15T12:00:00.000Z"
  },
  "meta": {
    "timestamp": "2027-04-15T12:00:00.000Z"
  }
}
```

#### Error Response (404 Not Found):
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Product with slug 'invalid-slug' was not found or is unavailable."
  }
}
```
```

---

## 3. WhatsApp Ordering & Concierge Telemetry

### 3.1 Log WhatsApp Order Intent
- **Endpoint:** `POST /api/v1/whatsapp-order`
- **Access:** Public (Rate-limited: 30 requests/min per IP)
- **Description:** Invoked whenever a shopper clicks "Order on WhatsApp" to capture lead telemetry and return the verified deep-link message payload.

#### Request Body Schema (Zod Validated):
```typescript
export const WhatsAppOrderIntentSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid(),
  targetCountry: z.enum(['US', 'GB', 'AE', 'CA']),
  currency: z.enum(['USD', 'GBP', 'AED', 'CAD']),
  displayedPrice: z.number().positive(),
  canonicalUrl: z.string().url(),
});
```

#### Response Example (201 Created):
```json
{
  "success": true,
  "data": {
    "intentId": "d8291a4e-128c-4f9e-990a-6c17e3a9c72f",
    "deepLink": "https://wa.me/1234567890?text=*NEW%20LUXURY%20ORDER%20INQUIRY*...",
    "recordedAt": "2027-04-15T12:30:00.000Z"
  }
}
```

---

## 4. Cart, Checkout & Orders Endpoints

### 4.1 Sync & Validate Cart Items
- **Endpoint:** `POST /api/v1/cart/sync`
- **Access:** Public
- **Description:** Validates local cart items against real-time database stock and active currency pricing before opening the drawer or checkout.

#### Request Body:
```json
{
  "currency": "AED",
  "items": [
    {
      "variantId": "1e2f3a4b-5c6d-7e8f-9a0b-1c2d3e4f5a6b",
      "quantity": 1
    }
  ]
}
```

#### Response Example (200 OK):
```json
{
  "success": true,
  "data": {
    "currency": "AED",
    "subtotal": 1395.00,
    "freeShippingEligible": true,
    "items": [
      {
        "variantId": "1e2f3a4b-5c6d-7e8f-9a0b-1c2d3e4f5a6b",
        "productTitle": "The Sofia Structured Leather Tote",
        "sku": "HB-SOF-BLK-OS",
        "colorName": "Noir Black",
        "sizeValue": "One Size",
        "unitPrice": 1395.00,
        "quantity": 1,
        "availableStock": 8,
        "isAvailable": true
      }
    ]
  }
}
```

---

### 4.2 Initialize Checkout Session
- **Endpoint:** `POST /api/v1/checkout/session`
- **Access:** Public (Supports Guest and Authenticated Users)
- **Description:** Verifies final inventory, calculates destination shipping fee, and generates a hosted payment checkout session URL (via Lemon Squeezy / Stripe adapter).

#### Request Body Schema:
```typescript
export const CreateCheckoutSessionSchema = z.object({
  customer: z.object({
    email: z.string().email(),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    phone: z.string().min(6),
  }),
  shippingAddress: z.object({
    addressLine1: z.string().min(1),
    addressLine2: z.string().optional(),
    city: z.string().min(1),
    stateProvince: z.string().min(1),
    postalCode: z.string().min(1),
    countryCode: z.enum(['US', 'GB', 'AE', 'CA']),
  }),
  currency: z.enum(['USD', 'GBP', 'AED', 'CAD']),
  items: z.array(
    z.object({
      variantId: z.string().uuid(),
      quantity: z.number().int().positive(),
    })
  ).min(1),
  couponCode: z.string().optional(),
});
```

#### Response Example (201 Created):
```json
{
  "success": true,
  "data": {
    "orderId": "8f3b0c9e-5a7a-42b7-a362-e9104b9c1d0e",
    "orderNumber": "ORD-2027-10842",
    "checkoutUrl": "https://checkout.lemonsqueezy.com/buy/...",
    "subtotal": 380.00,
    "shippingFee": 0.00,
    "totalAmount": 380.00,
    "currency": "USD"
  }
}
```

---

### 4.3 Payment Gateway Webhook
- **Endpoint:** `POST /api/v1/webhooks/payment`
- **Access:** Protected via Webhook Signature Verification
- **Description:** Handles automated payment notifications from the merchant gateway (Lemon Squeezy / Stripe).
- **Execution Workflow:**
  1. Validates webhook signature (`x-signature` header) against `WEBHOOK_SIGNING_SECRET`.
  2. Inspects event type (`order_created`, `payment_success`, `charge_refunded`).
  3. Updates database `orders` table: `payment_status = 'PAID'`, `status = 'CONFIRMED'`.
  4. Executes atomic PostgreSQL inventory decrement for ordered variants.
  5. Queues transactional order confirmation email via Resend / SendGrid.

#### Webhook Response:
```json
{ "received": true }
```

---

## 5. Currency & Rates Endpoints

### 5.1 Get Active Currency Rates
- **Endpoint:** `GET /api/v1/currency/rates`
- **Access:** Public (Cached for 1 hour at edge)

#### Response Example:
```json
{
  "success": true,
  "data": {
    "base": "USD",
    "rates": {
      "USD": { "rate": 1.0, "symbol": "$", "bufferPct": 0.0 },
      "GBP": { "rate": 0.785, "symbol": "£", "bufferPct": 2.0 },
      "AED": { "rate": 3.6725, "symbol": "AED", "bufferPct": 1.5 },
      "CAD": { "rate": 1.395, "symbol": "CA$", "bufferPct": 2.0 }
    },
    "lastUpdated": "2027-04-15T06:00:00.000Z"
  }
}
```

---

## 6. Admin Management Endpoints

### 6.1 Update Order Status & Tracking
- **Endpoint:** `PATCH /api/v1/admin/orders/[id]/status`
- **Access:** Admin Only (Requires Supabase JWT with `role: admin`)

#### Request Body:
```json
{
  "status": "SHIPPED",
  "carrierName": "DHL Express",
  "trackingNumber": "DHL-9847201842",
  "trackingUrl": "https://www.dhl.com/en/express/tracking.html?AWB=9847201842",
  "notifyCustomer": true
}
```

#### Response Example:
```json
{
  "success": true,
  "data": {
    "orderId": "8f3b0c9e-5a7a-42b7-a362-e9104b9c1d0e",
    "status": "SHIPPED",
    "trackingNumber": "DHL-9847201842",
    "updatedAt": "2027-04-16T09:15:00.000Z"
  }
}
```

---

### 6.2 Manual WhatsApp Order Conversion
- **Endpoint:** `POST /api/v1/admin/whatsapp-orders/convert`
- **Access:** Admin Only
- **Description:** Allows customer support associates to turn a WhatsApp chat into a formalized pending or paid order.
