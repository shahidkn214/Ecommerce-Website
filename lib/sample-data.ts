/**
 * Static category configuration used for storefront navigation and category banners.
 * All product items, variants, pricing, and inventory are loaded strictly from Supabase.
 */
export const CATEGORIES_CONFIG = [
  {
    key: 'handbags',
    title: "Women's Handbags",
    shortTitle: 'Handbags',
    slug: 'handbags',
    tagline: 'Architectural silhouettes, structured leather, and clean hardware.',
    heroImage: '/images/categories/category-handbags.jpg',
    subcategories: ['Structured Totes', 'Crossbody Bags', 'Evening Clutches', 'Shoulder Bags'],
  },
  {
    key: 'shoes',
    title: "Women's Shoes",
    shortTitle: 'Shoes',
    slug: 'shoes',
    tagline: 'Pointed stilettos, kitten heel pumps, and tailored penny loafers.',
    heroImage: '/images/categories/category-shoes.jpg',
    subcategories: ['Pointed Stilettos', 'Slingback Pumps', 'Tailored Loafers', 'Kitten Heels'],
  },
  {
    key: 'sandals',
    title: "Women's Sandals",
    shortTitle: 'Sandals',
    slug: 'sandals',
    tagline: 'Minimalist leather slides, strappy evening heels, and platform espadrilles.',
    heroImage: '/images/categories/category-sandals.jpg',
    subcategories: ['Minimalist Slides', 'Strappy Evening', 'Platform Espadrilles'],
  },
];
