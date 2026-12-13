'use client';

import React, { useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Perspective3DCard } from './Perspective3DCard';
import { useStoreSettings } from './StoreSettingsContext';

export function Hero3DStage() {
  const storeSettings = useStoreSettings();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 18, y: ny * 12 });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setParallax({ x: 0, y: 0 });
  }, []);

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-screen min-h-[680px] max-h-[960px] w-full overflow-hidden bg-[#1A1918]"
    >
      {/* Background Campaign Image with Subtle 3D Depth Parallax */}
      <div
        className="absolute inset-[-24px] transition-transform duration-500 ease-out will-change-transform"
        style={{
          transform: `translate3d(${(-parallax.x).toFixed(1)}px, ${(-parallax.y).toFixed(1)}px, 0) scale(1.04)`,
        }}
      >
        <Image
          src="/images/hero/homepage-hero-bright.jpg"
          alt={`${storeSettings.storeName} Spring Summer Campaign`}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Studio Lighting Vignette */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-black/35" />

      {/* Foreground 3D Editorial Stage */}
      <div className="relative z-10 h-full max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col lg:flex-row lg:items-end justify-end lg:justify-between pb-12 md:pb-20 pt-24 gap-10">
        {/* Left: Sculpted Typography & Ghost CTA */}
        <div
          className="max-w-2xl space-y-5 transition-transform duration-500 ease-out"
          style={{
            transform: `translate3d(${(parallax.x * 0.35).toFixed(1)}px, ${(parallax.y * 0.35).toFixed(1)}px, 0)`,
          }}
        >
          <span className="text-[11px] uppercase tracking-[0.26em] font-sans text-white/85 block">
            Spring / Summer 2027
          </span>
          <h1 className="text-4xl sm:text-6xl md:text-[68px] font-serif font-normal text-white tracking-tight leading-[1.03]">
            Sculpted Form, Quiet Luxury
          </h1>
          <div className="pt-3 flex flex-wrap items-center gap-4">
            <Link
              href="/shop/woman-handbags"
              className="inline-block px-8 py-3.5 bg-transparent border border-white/85 text-white text-[11px] font-sans uppercase tracking-[0.22em] hover:bg-white hover:text-[#1A1918] transition-all duration-300"
            >
              Explore Collection
            </Link>
            <Link
              href="/shop/woman-sandals"
              className="inline-flex items-center gap-2 text-[11px] font-sans uppercase tracking-[0.2em] text-white/85 hover:text-white transition-colors py-2"
            >
              <span>Shop Footwear</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.35} />
            </Link>
          </div>
        </div>

        {/* Right: Floating 3D Sculptural Atelier Spotlight Card */}
        <div className="hidden lg:block w-[270px] shrink-0">
          <Perspective3DCard maxTilt={10} scaleOnHover={1.03} glareOpacity={0.22}>
            <Link
              href="/product/sofia-structured-tote"
              className="block bg-[#FAF9F6]/92 backdrop-blur-md p-3 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.45)] border border-white/40 group"
            >
              <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-[#F2F0EC]">
                <Image
                  src="/images/products/sofia-tote-primary.jpg"
                  alt="The Sofia Structured Tote"
                  fill
                  sizes="270px"
                  className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div className="pt-3 pb-0.5 flex items-end justify-between gap-2 text-[#1A1918]">
                <div>
                  <span className="text-[9px] uppercase tracking-[0.2em] text-[#6E6A64] font-sans block">
                    Atelier Highlight
                  </span>
                  <p className="font-serif text-sm leading-snug">
                    The Sofia Tote
                  </p>
                </div>
                <span className="text-xs font-sans text-[#6E6A64]">$1,450</span>
              </div>
            </Link>
          </Perspective3DCard>
        </div>
      </div>
    </section>
  );
}
