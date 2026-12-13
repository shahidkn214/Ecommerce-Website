import { Database, Json } from './database.types';

export type ProductRow = Database['public']['Tables']['products']['Row'];
export type CategoryRow = Database['public']['Tables']['categories']['Row'];
export type VariantRow = Database['public']['Tables']['product_variants']['Row'];
export type ProductImageRow = Database['public']['Tables']['product_images']['Row'];
export type CategoryAttributesRow = Database['public']['Tables']['category_attributes']['Row'];

export interface ProductWithRelations extends ProductRow {
  category: CategoryRow;
  variants: VariantRow[];
  images: ProductImageRow[];
  attributes?: CategoryAttributesRow | null;
}

export interface ProductCardData {
  id: string;
  title: string;
  slug: string;
  categoryName: string;
  categorySlug: string;
  basePriceUsd: number;
  compareAtPriceUsd?: number | null;
  primaryImage: string;
  secondaryImage?: string | null;
  colors: Array<{
    name: string;
    hex: string;
  }>;
  isAvailable: boolean;
  isFeatured: boolean;
}

export interface FormattedProductDetail {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string;
  basePriceUsd: number;
  compareAtPriceUsd: number | null;
  primaryMaterial: string | null;
  hardwareFinish: string | null;
  countryOfOrigin: string | null;
  careInstructions: string | null;
  isFeatured: boolean;
  isAvailable: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
  };
  attributes: {
    dimensionLengthCm: number | null;
    dimensionWidthCm: number | null;
    dimensionHeightCm: number | null;
    strapDropCm: number | null;
    handleDropCm: number | null;
    closureType: string | null;
    compartmentsCount: number | null;
    heelHeightMm: number | null;
    toeStyle: string | null;
    insoleMaterial: string | null;
    soleConstruction: string | null;
    extraAttributes: Json;
  } | null;
  variants: Array<{
    id: string;
    sku: string;
    colorName: string;
    colorHex: string;
    sizeValue: string;
    sizeSystem: string | null;
    stockQuantity: number;
    isAvailable: boolean;
    isPurchasable: boolean;
    priceOverrideUsd: number | null;
    effectivePriceUsd: number;
  }>;
  images: Array<{
    id: string;
    url: string;
    altText: string;
    isPrimary: boolean;
    displayOrder: number;
    variantId: string | null;
  }>;
  createdAt: string;
  updatedAt: string;
}
