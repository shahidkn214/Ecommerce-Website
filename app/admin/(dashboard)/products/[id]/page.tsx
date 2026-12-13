import React from 'react';
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  ProductForm,
  type AdminCategoryOption,
  type ProductFormInitialData,
} from '@/components/admin/ProductForm';

export const dynamic = 'force-dynamic';

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditAdminProductPage({ params }: EditProductPageProps) {
  const { id } = await params;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return (
      <div className="p-6 bg-white rounded-[15px] border border-[#eaeaea] text-xs text-amber-800">
        SUPABASE_SERVICE_ROLE_KEY is required on the server to edit products.
      </div>
    );
  }

  const adminClient = createAdminClient();
  const [{ data: categoriesData }, { data: productData }] = await Promise.all([
    adminClient
      .from('categories')
      .select('id, name, slug')
      .order('display_order', { ascending: true }),
    adminClient
      .from('products')
      .select('*, variants:product_variants(*), images:product_images(*)')
      .eq('id', id)
      .maybeSingle(),
  ]);

  if (!productData) {
    notFound();
  }

  const p = productData as any;

  const initialData: ProductFormInitialData = {
    id: p.id,
    categoryId: p.category_id,
    title: p.title,
    slug: p.slug,
    shortDescription: p.short_description ?? '',
    description: p.description ?? '',
    basePriceUsd: Number(p.base_price_usd ?? 0),
    compareAtPriceUsd:
      p.compare_at_price_usd !== null && p.compare_at_price_usd !== undefined
        ? String(p.compare_at_price_usd)
        : '',
    primaryMaterial: p.primary_material ?? '',
    hardwareFinish: p.hardware_finish ?? '',
    countryOfOrigin: p.country_of_origin ?? '',
    careInstructions: p.care_instructions ?? '',
    isFeatured: Boolean(p.is_featured),
    status: p.status ?? 'DRAFT',
    metaTitle: p.meta_title ?? '',
    metaDescription: p.meta_description ?? '',
    variants: (p.variants ?? []).map((v: any) => ({
      id: v.id,
      sku: v.sku,
      barcode: v.barcode ?? null,
      colorName: v.color_name,
      colorHex: v.color_hex,
      sizeValue: v.size_value,
      sizeSystem: v.size_system ?? 'EU',
      stockQuantity: Number(v.stock_quantity ?? 0),
      lowStockThreshold: Number(v.low_stock_threshold ?? 3),
      priceOverrideUsd:
        v.price_override_usd !== null && v.price_override_usd !== undefined
          ? Number(v.price_override_usd)
          : null,
      weightGrams: Number(v.weight_grams ?? 800),
      isAvailable: Boolean(v.is_available),
    })),
    images: (p.images ?? []).map((img: any) => ({
      id: img.id,
      imageUrl: img.image_url,
      altText: img.alt_text,
      displayOrder: Number(img.display_order ?? 0),
      isPrimary: Boolean(img.is_primary),
    })),
  };

  return (
    <ProductForm
      categories={(categoriesData ?? []) as AdminCategoryOption[]}
      initialData={initialData}
    />
  );
}
