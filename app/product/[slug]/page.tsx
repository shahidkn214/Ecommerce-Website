import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProductDetailBySlug } from '@/lib/data/catalog';
import { getProductionSiteUrl } from '@/lib/constants';
import { ProductDetailView } from './ProductDetailView';
import { WhatsAppCTA } from '@/components/storefront/WhatsAppCTA';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildProductJsonLd } from '@/lib/seo/structuredData';

export const revalidate = 60;

interface ProductPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getProductionSiteUrl();

  if (!slug || slug.trim() === '') {
    return { title: 'Product Not Found' };
  }

  const { product } = await getProductDetailBySlug(slug);
  if (!product) {
    return { title: 'Product Not Found' };
  }

  const canonicalUrl = `${siteUrl}/product/${product.slug}`;
  const isTargetProduct = product.slug === 'caseymia-fashion-bags-06-black';
  const categoryName = product.category?.name?.trim();
  const title = isTargetProduct
    ? `${product.title} — Women's Handbag`
    : product.title;
  const fallbackBase =
    product.shortDescription?.trim() || product.description.trim().slice(0, 130);
  const description = isTargetProduct
    ? `Shop ${product.title} (SKU: ME-CSY-BLK-06) in Noir Black, One Size for $${product.basePriceUsd.toFixed(2)} USD. ${
        categoryName
          ? `Available online in the ${categoryName} collection at Maison Élan.`
          : 'Available online at Maison Élan.'
      }`
    : categoryName
    ? `${fallbackBase}${fallbackBase.endsWith('.') ? '' : '.'} Available in the ${categoryName} collection at Maison Élan.`
    : fallbackBase;
  const primaryImage = product.images[0]?.url;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title: `${title} | Maison Élan`,
      description,
      ...(primaryImage
        ? {
            images: [
              {
                url: primaryImage,
                alt: `${product.title} — Primary Product View`,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;

  if (!slug || slug.trim() === '') {
    notFound();
  }

  // Fetch product from real database via server-side helper
  const { product, relatedProducts, isCatalogAvailable, errorMessage } =
    await getProductDetailBySlug(slug);

  // If Supabase environment is unavailable / connecting
  if (!isCatalogAvailable) {
    return (
      <div className="container mx-auto px-4 md:px-8 py-16 md:py-24 bg-white">
        <div className="py-20 text-center bg-[#F8F7F5] rounded-lg border border-[#EAE8E5] p-8 space-y-4 max-w-xl mx-auto">
          <span className="text-[10px] uppercase tracking-widest text-brand-muted font-sans font-medium block">
            Catalog Notice
          </span>
          <h1 className="text-xl md:text-2xl font-serif text-brand-onyx font-normal">
            Product Catalog Updating
          </h1>
          <p className="text-xs sm:text-sm font-sans text-brand-muted leading-relaxed font-light">
            {errorMessage ||
              'The live product catalog database is currently updating. In the meantime, our private concierge is available on WhatsApp to assist with private inquiries and custom orders.'}
          </p>
          <div className="pt-2">
            <WhatsAppCTA variant="card" />
          </div>
        </div>
      </div>
    );
  }

  // If product is not found or inactive, trigger Next.js 404
  if (!product) {
    notFound();
  }

  return (
    <>
      <JsonLd data={buildProductJsonLd(product)} />
      <ProductDetailView product={product} relatedProducts={relatedProducts} />
    </>
  );
}
