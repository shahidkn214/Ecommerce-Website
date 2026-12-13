import React from 'react';
import { getAllActiveProducts } from '@/lib/data/catalog';
import { CatalogProductCard } from '@/components/storefront/CatalogProductCard';
import { HeroBannerCarousel } from '@/components/storefront/HeroBannerCarousel';
import { WhatsAppCTA } from '@/components/storefront/WhatsAppCTA';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildHomeJsonLd } from '@/lib/seo/structuredData';

export const revalidate = 60;

export default async function HomePage() {
  const { products: liveProducts, isCatalogAvailable } = await getAllActiveProducts();
  const hasProducts = isCatalogAvailable && liveProducts.length > 0;

  return (
    <div className="bg-[#f7f7f7] text-[#3e454c] pb-20 space-y-14">
      <JsonLd data={buildHomeJsonLd()} />
      {/* ─── 1. BANNER CAROUSEL ────────────────────────────────────────────── */}
      <HeroBannerCarousel />

      {/* ─── 2. LIVE CATALOG SECTION ───────────────────────────────────────── */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8 pb-4 border-b border-[#e2e5e8]">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#6e757c] font-sans font-semibold block mb-1">
              Complete Catalog
            </span>
            <h2 className="text-2xl md:text-3xl font-serif text-[#3e454c] font-normal">
              All Products ({liveProducts.length})
            </h2>
          </div>
        </div>

        {hasProducts ? (
          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {liveProducts.map((product) => (
              <CatalogProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="max-w-xl mx-auto py-4">
            <Perspective3DCard
              maxTilt={3}
              scaleOnHover={1.005}
              glareOpacity={0.08}
              className="rounded-[15px] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.12)]"
            >
              <div className="bg-white rounded-[15px] border border-[#eaeaea] px-6 py-10 sm:p-10 text-center space-y-3">
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#e5bc41] bg-[#3e454c] px-3 py-1 rounded-full font-sans font-semibold inline-block">
                  Curated Catalog
                </span>
                <h3 className="text-xl sm:text-2xl font-serif text-[#3e454c] font-normal">
                  New Collection Arriving Soon
                </h3>
                <p className="text-xs sm:text-sm font-sans text-[#6e757c] leading-relaxed max-w-md mx-auto">
                  Our seasonal silhouettes are currently being prepared. Explore our atelier philosophy or contact our private concierge for bespoke inquiries.
                </p>
              </div>
            </Perspective3DCard>
          </div>
        )}
      </section>

      {/* ─── 3. WHATSAPP CONCIERGE ─────────────────────────────────────────── */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <WhatsAppCTA variant="card" />
      </section>
    </div>
  );
}
