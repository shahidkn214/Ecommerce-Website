'use client';

import React from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search, MessageCircle } from 'lucide-react';
import { ProductCardData } from '@/types/product.types';
import { BRAND_CONFIG } from '@/lib/constants';
import { useStoreSettings } from './StoreSettingsContext';
import { CatalogProductCard } from './CatalogProductCard';
import { WhatsAppCTA } from './WhatsAppCTA';
import { Perspective3DCard } from './Perspective3DCard';

interface CollectionCatalogViewProps {
  initialProducts: ProductCardData[];
  total: number;
  totalPages: number;
  currentPage: number;
  isCatalogAvailable: boolean;
  categoryTitle: string;
  errorMessage?: string;
}

export function CollectionCatalogView({
  initialProducts,
  total,
  totalPages,
  currentPage,
  isCatalogAvailable,
  categoryTitle,
  errorMessage,
}: CollectionCatalogViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentSort = searchParams.get('sort') || 'featured';
  const currentSearch = searchParams.get('search') || '';

  const storeSettings = useStoreSettings();
  const baseWaNumber = (
    storeSettings.whatsappNumber || BRAND_CONFIG.defaultWhatsAppNumber
  ).replace(/[^0-9]/g, '');
  const brandName = storeSettings.storeName || BRAND_CONFIG.name;
  const waUrl = `https://wa.me/${baseWaNumber}?text=${encodeURIComponent(
    `Hello ${brandName}, I would like to inquire about ${categoryTitle}.`
  )}`;

  const updateQueryParams = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') {
      params.delete('page');
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const searchVal = formData.get('search') as string;
    updateQueryParams('search', searchVal.trim());
  };

  return (
    <div className="space-y-8">
      {/* Catalog Filter & Utility Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 rounded-[12px] bg-white border border-[#eaeaea] shadow-xs text-xs font-sans">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <span className="text-[#6e757c]">
            Showing <strong className="text-[#3e454c] font-semibold">{initialProducts.length}</strong> of{' '}
            <strong className="text-[#3e454c] font-semibold">{total}</strong> pieces
          </span>

          <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-64">
            <input
              type="text"
              name="search"
              defaultValue={currentSearch}
              placeholder="Search in this collection..."
              className="w-full bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg px-3 py-2 pl-8 text-xs text-[#3e454c] placeholder:text-[#6e757c]/70 focus:outline-none focus:bg-white focus:border-[#3e454c] transition-colors"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6e757c] pointer-events-none" />
          </form>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
          {currentSearch && (
            <button
              onClick={() => updateQueryParams('search', '')}
              className="text-[#6e757c] hover:text-[#3e454c] underline underline-offset-4 text-[11px]"
            >
              Clear search
            </button>
          )}

          <div className="flex items-center gap-2">
            <span className="text-[#6e757c]">Sort by:</span>
            <select
              value={currentSort}
              onChange={(e) => updateQueryParams('sort', e.target.value)}
              className="bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg px-3 py-2 text-xs text-[#3e454c] focus:outline-none focus:border-[#3e454c] transition-colors cursor-pointer"
            >
              <option value="featured">Featured First</option>
              <option value="newest">Newest Releases</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {!isCatalogAvailable ? (
        /* 3D Database / Catalog Connecting Card (Clean, Unsquished, Single CTA) */
        <div className="max-w-xl mx-auto py-4">
          <Perspective3DCard
            maxTilt={4}
            scaleOnHover={1.01}
            glareOpacity={0.1}
            className="rounded-[15px] shadow-[0_22px_48px_-14px_rgba(62,69,76,0.16)]"
          >
            <div className="py-12 px-8 text-center bg-white rounded-[15px] border border-[#eaeaea] space-y-4">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#e5bc41] bg-[#3e454c] px-3 py-1 rounded-full font-sans font-semibold inline-block">
                Catalog Notice
              </span>
              <h2 className="text-2xl md:text-3xl font-serif text-[#3e454c] font-normal">
                {categoryTitle} Catalog Connecting
              </h2>
              <p className="text-xs sm:text-sm font-sans text-[#6e757c] leading-relaxed max-w-md mx-auto">
                {errorMessage ||
                  'The live product catalog database is currently updating. Our private concierge is available on WhatsApp to assist with private inquiries and custom orders.'}
              </p>
              <div className="pt-2">
                {storeSettings.whatsappOrderingEnabled ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Contact WhatsApp Concierge</span>
                  </a>
                ) : (
                  <p className="text-xs text-[#6e757c] font-sans">
                    WhatsApp concierge ordering is currently unavailable.
                  </p>
                )}
              </div>
            </div>
          </Perspective3DCard>
        </div>
      ) : initialProducts.length === 0 ? (
        /* Empty Results State */
        <div className="max-w-md mx-auto py-4">
          <Perspective3DCard
            maxTilt={4}
            scaleOnHover={1.01}
            glareOpacity={0.1}
            className="rounded-[15px] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.12)]"
          >
            <div className="py-12 px-8 text-center bg-white rounded-[15px] border border-[#eaeaea] space-y-3">
              <h2 className="text-xl font-serif text-[#3e454c] font-normal">
                No Silhouettes Found
              </h2>
              <p className="text-xs font-sans text-[#6e757c] leading-relaxed">
                {currentSearch
                  ? `No pieces in ${categoryTitle} matched "${currentSearch}".`
                  : `There are currently no active products in ${categoryTitle}.`}
              </p>
              {currentSearch && (
                <button
                  onClick={() => updateQueryParams('search', '')}
                  className="mt-2 px-5 py-2 bg-[#3e454c] text-[#e5bc41] text-xs font-sans uppercase tracking-wider rounded-lg font-semibold"
                >
                  View All {categoryTitle}
                </button>
              )}
            </div>
          </Perspective3DCard>
        </div>
      ) : (
        /* Products Grid */
        <div className="space-y-10">
          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {initialProducts.map((product) => (
              <CatalogProductCard key={product.id} product={product} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6 border-t border-[#e2e5e8] text-xs font-sans">
              <button
                disabled={currentPage <= 1}
                onClick={() => updateQueryParams('page', String(currentPage - 1))}
                className="px-4 py-2 bg-white border border-[#e2e5e8] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#e5bc41] text-[#3e454c] font-medium transition-colors"
              >
                Previous
              </button>

              <span className="px-3 py-1.5 text-[#6e757c]">
                Page <strong className="text-[#3e454c] font-semibold">{currentPage}</strong> of{' '}
                <strong className="text-[#3e454c] font-semibold">{totalPages}</strong>
              </span>

              <button
                disabled={currentPage >= totalPages}
                onClick={() => updateQueryParams('page', String(currentPage + 1))}
                className="px-4 py-2 bg-white border border-[#e2e5e8] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#e5bc41] text-[#3e454c] font-medium transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Category Bottom Assistance (shown when catalog is available so it never duplicates) */}
      {isCatalogAvailable && (
        <div className="pt-4">
          <WhatsAppCTA variant="card" />
        </div>
      )}
    </div>
  );
}
