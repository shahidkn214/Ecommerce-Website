'use client';

import React from 'react';
import Image from 'next/image';
import { Perspective3DCard } from './Perspective3DCard';
import { useStoreSettings } from './StoreSettingsContext';

interface CollectionBannerProps {
  title: string;
  tagline: string;
  imageSrc: string;
  subcategories?: string[];
  activeSubcategory?: string;
  onSelectSubcategory?: (sub: string) => void;
}

export function CollectionBanner({
  title,
  tagline,
  imageSrc,
  subcategories = [],
  activeSubcategory,
  onSelectSubcategory,
}: CollectionBannerProps) {
  const storeSettings = useStoreSettings();
  return (
    <div className="w-full space-y-6">
      {/* 3D Editorial Category Hero Card */}
      <Perspective3DCard
        maxTilt={3}
        scaleOnHover={1.005}
        glareOpacity={0.1}
        className="rounded-[15px] shadow-[0_22px_48px_-14px_rgba(62,69,76,0.2)]"
      >
        <div className="relative h-[220px] sm:h-[260px] md:h-[300px] w-full overflow-hidden rounded-[15px] bg-[#3e454c]">
          <Image
            src={imageSrc}
            alt={title}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#24292e]/85 via-[#24292e]/50 to-transparent" />
          <div className="relative z-10 h-full flex flex-col justify-center px-6 sm:px-10 md:px-14 max-w-2xl space-y-2.5">
            <span className="text-[10px] uppercase tracking-[0.22em] font-sans font-semibold text-[#e5bc41]">
              {storeSettings.storeName} Collection
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-normal text-white tracking-tight">
              {title}
            </h1>
            <p className="text-xs sm:text-sm font-sans text-white/85 leading-relaxed max-w-lg">
              {tagline}
            </p>
          </div>
        </div>
      </Perspective3DCard>

      {/* Subcategory Pills Filter Bar */}
      {subcategories.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            onClick={() => onSelectSubcategory?.('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-sans font-medium transition-all ${
              !activeSubcategory || activeSubcategory === 'all'
                ? 'bg-[#3e454c] text-[#e5bc41] shadow-xs'
                : 'bg-white text-[#3e454c] hover:bg-[#e5bc41] border border-[#e2e5e8]'
            }`}
          >
            All
          </button>
          {subcategories.map((sub) => {
            const isSelected = activeSubcategory === sub;
            return (
              <button
                key={sub}
                onClick={() => onSelectSubcategory?.(sub)}
                className={`px-4 py-1.5 rounded-full text-xs font-sans font-medium transition-all ${
                  isSelected
                    ? 'bg-[#3e454c] text-[#e5bc41] shadow-xs'
                    : 'bg-white text-[#3e454c] hover:bg-[#e5bc41] border border-[#e2e5e8]'
                }`}
              >
                {sub}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
