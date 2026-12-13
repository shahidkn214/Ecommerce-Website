import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { CollectionCatalogView } from '@/components/storefront/CollectionCatalogView';
import { getCategoryCatalog } from '@/lib/data/catalog';
import { getPublicStoreSettings } from '@/lib/data/storeSettings';
import { getProductionSiteUrl } from '@/lib/constants';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';
import { CollectionBreadcrumb } from '@/components/storefront/CollectionBreadcrumb';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildCollectionJsonLd } from '@/lib/seo/structuredData';

export const revalidate = 60;

const WOMAN_HANDBAGS_SEO = {
  title: "Women's Luxury Handbags | Shoulder Bags & Totes",
  description:
    "Shop women's luxury handbags online. Explore elegant handbags for women, structured silhouettes, and versatile shoulder bags and totes with USD pricing.",
  h1: "Women's Luxury Handbags",
  faqs: [
    {
      question: 'What pricing and currency options are available for handbags?',
      answer:
        'All handbags display transparent pricing in USD by default. You can switch your preferred display currency from the storefront header, and final checkout totals are verified server-side.',
    },
    {
      question: 'How can I check available colors, sizes, and stock before ordering?',
      answer:
        'Open any handbag product page to view live variant availability, SKU details, color options, sizing, and current stock status before adding an item to your cart or inquiring via WhatsApp.',
    },
    {
      question: 'Where can I find shipping and return details for handbag orders?',
      answer:
        'Visit our Shipping & Returns page for current delivery and return policies, or reach out through our Contact page if you have questions before placing an order.',
    },
  ],
};

interface DynamicCategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    search?: string;
    sort?: 'newest' | 'price_asc' | 'price_desc' | 'featured';
    page?: string;
  }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getProductionSiteUrl();

  const supabase = await createClient();
  const { data: category } = (await supabase
    .from('categories')
    .select('name, slug, description')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()) as {
    data: { name: string; slug: string; description: string | null } | null;
  };

  if (!category) {
    return { title: 'Collection Not Found' };
  }

  const isWomanHandbags = category.slug === 'woman-handbags';
  const canonicalUrl = `${siteUrl}/shop/${category.slug}`;
  const title = isWomanHandbags ? WOMAN_HANDBAGS_SEO.title : category.name;
  const description = isWomanHandbags
    ? WOMAN_HANDBAGS_SEO.description
    : category.description ||
      `Explore our curated ${category.name} collection.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title,
      description,
    },
  };
}

export default async function DynamicCategoryPage({
  params,
  searchParams,
}: DynamicCategoryPageProps) {
  const { slug } = await params;
  const sp = await searchParams;

  const supabase = await createClient();
  const { data: category } = (await supabase
    .from('categories')
    .select('id, name, slug, description, is_active')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()) as {
    data: {
      id: string;
      name: string;
      slug: string;
      description: string | null;
      is_active: boolean;
    } | null;
  };

  if (!category) {
    notFound();
  }

  const pageNum = sp.page ? parseInt(sp.page, 10) || 1 : 1;
  const sortOption = sp.sort || 'featured';
  const searchQuery = sp.search || undefined;

  const [catalogResult, storeSettings] = await Promise.all([
    getCategoryCatalog({
      categorySlug: category.slug,
      search: searchQuery,
      sort: sortOption,
      page: pageNum,
      pageSize: 12,
    }),
    getPublicStoreSettings(),
  ]);

  const isWomanHandbags = category.slug === 'woman-handbags';

  return (
    <div className="min-h-screen bg-[#f7f7f7]">
      <JsonLd
        data={buildCollectionJsonLd({
          name: category.name,
          slug: category.slug,
          description: isWomanHandbags
            ? WOMAN_HANDBAGS_SEO.description
            : category.description,
          products: catalogResult.products,
        })}
      />
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-8 md:py-12 space-y-8">
        <CollectionBreadcrumb categoryName={category.name} />
        <Perspective3DCard
          maxTilt={3}
          scaleOnHover={1.005}
          glareOpacity={0.1}
          className="rounded-[15px] shadow-[0_22px_48px_-14px_rgba(62,69,76,0.18)]"
        >
          <div className="rounded-[15px] bg-[#3e454c] text-white px-6 sm:px-10 md:px-14 py-10 sm:py-14 space-y-2.5">
            <span className="text-[10px] uppercase tracking-[0.22em] font-sans font-semibold text-[#e5bc41] block">
              {storeSettings.storeName} Collection
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-normal text-white tracking-tight">
              {isWomanHandbags ? WOMAN_HANDBAGS_SEO.h1 : category.name}
            </h1>
            {(isWomanHandbags ? WOMAN_HANDBAGS_SEO.description : category.description) && (
              <p className="text-xs sm:text-sm font-sans text-white/85 leading-relaxed max-w-lg">
                {isWomanHandbags ? WOMAN_HANDBAGS_SEO.description : category.description}
              </p>
            )}
          </div>
        </Perspective3DCard>

        {isWomanHandbags && (
          <section className="rounded-[15px] bg-white border border-[#eaeaea] px-6 sm:px-8 py-6 space-y-3">
            <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#3e454c]">
              Explore Elegant Handbags for Women
            </h2>
            <p className="text-xs sm:text-sm font-sans text-[#6e757c] leading-relaxed max-w-3xl">
              Discover women&apos;s luxury handbags curated for everyday polish and evening versatility. When shopping for premium handbags online, our collection focuses on clean proportions alongside timeless silhouettes inspired by classic leather handbags for women, handcrafted leather handbags, and structured women&apos;s shoulder bags and totes. Browse live availability, compare options with transparent USD pricing, and review our{' '}
              <Link
                href="/shipping-returns"
                className="text-[#3e454c] underline underline-offset-4 hover:text-[#e5bc41] transition-colors"
              >
                shipping and returns policy
              </Link>{' '}
              or{' '}
              <Link
                href="/contact"
                className="text-[#3e454c] underline underline-offset-4 hover:text-[#e5bc41] transition-colors"
              >
                contact our team
              </Link>{' '}
              with any product questions before ordering.
            </p>
          </section>
        )}

        <div className="space-y-4">
          {isWomanHandbags && (
            <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#3e454c]">
              Shop the Handbags Collection
            </h2>
          )}
          <CollectionCatalogView
            initialProducts={catalogResult.products}
            total={catalogResult.total}
            totalPages={catalogResult.totalPages}
            currentPage={catalogResult.currentPage}
            isCatalogAvailable={catalogResult.isCatalogAvailable}
            categoryTitle={category.name}
            errorMessage={catalogResult.errorMessage}
          />
        </div>

        {isWomanHandbags && (
          <section className="rounded-[15px] bg-white border border-[#eaeaea] px-6 sm:px-8 py-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#eaeaea] pb-4">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#3e454c]">
                Frequently Asked Questions
              </h2>
              <Link
                href="/about"
                className="text-xs font-sans uppercase tracking-wider text-[#3e454c] underline underline-offset-4 hover:text-[#e5bc41] transition-colors"
              >
                About {storeSettings.storeName}
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {WOMAN_HANDBAGS_SEO.faqs.map((faq) => (
                <div key={faq.question} className="space-y-1.5">
                  <h3 className="text-sm font-serif font-medium text-[#3e454c]">
                    {faq.question}
                  </h3>
                  <p className="text-xs font-sans text-[#6e757c] leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
