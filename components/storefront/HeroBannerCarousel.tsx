'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const SLIDES = [
  {
    id: 1,
    eyebrow: 'Spring / Summer Collection',
    title: 'Sculpted Form, Quiet Luxury',
    subtitle: 'Handcrafted Italian leather handbags, stilettos, and minimalist sandals.',
    ctaLabel: 'Shop Handbags',
    ctaHref: '/shop/woman-handbags',
    image: '/images/hero/homepage-hero-bright.jpg',
  },
  {
    id: 2,
    eyebrow: 'Signature Leather Goods',
    title: 'Architectural Totes & Clutches',
    subtitle: 'Full-grain Italian calfskin with brushed 18k gold hardware.',
    ctaLabel: 'Explore Handbags',
    ctaHref: '/shop/woman-handbags',
    image: '/images/categories/category-handbags.jpg',
  },
  {
    id: 3,
    eyebrow: 'Resort & Warm Weather',
    title: 'Minimalist Leather Sandals',
    subtitle: 'Supple nappa slides and strappy evening heels.',
    ctaLabel: 'Shop Sandals',
    ctaHref: '/shop/woman-sandals',
    image: '/images/categories/category-sandals.jpg',
  },
];

export function HeroBannerCarousel() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[active];

  return (
    <section className="relative w-full h-[380px] sm:h-[440px] md:h-[500px] overflow-hidden bg-[#3e454c]">
      <div key={current.id} className="absolute inset-0 z-10">
        <Image
          src={current.image}
          alt={current.title}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#24292e]/85 via-[#24292e]/45 to-transparent" />
      </div>

      {/* Slide Content */}
      <div className="relative z-20 h-full container mx-auto px-6 sm:px-14 md:px-16 pb-6 flex flex-col justify-center max-w-4xl">
        <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] sm:tracking-[0.22em] text-[#e5bc41] font-sans font-semibold mb-2 block">
          {current.eyebrow}
        </span>
        <h1 className="text-2xl min-[375px]:text-3xl sm:text-5xl font-serif text-white font-normal leading-tight mb-3 max-w-xl">
          {current.title}
        </h1>
        <p className="text-xs sm:text-sm text-white/85 font-sans max-w-md mb-5 sm:mb-6 leading-relaxed">
          {current.subtitle}
        </p>
        <div>
          <Link
            href={current.ctaHref}
            className="inline-block px-5 sm:px-6 py-2.5 sm:py-3 bg-[#e5bc41] hover:bg-[#d8af34] text-[#3e454c] text-xs font-sans uppercase tracking-wider font-semibold rounded-[2px] transition-colors shadow-sm"
          >
            {current.ctaLabel}
          </Link>
        </div>
      </div>

      {/* Prev / Next Arrows */}
      <button
        type="button"
        onClick={() => setActive((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
        className="hidden sm:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/30 hover:bg-black/55 text-white transition-colors"
        aria-label="Previous slide"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={() => setActive((prev) => (prev + 1) % SLIDES.length)}
        className="hidden sm:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/30 hover:bg-black/55 text-white transition-colors"
        aria-label="Next slide"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Slide Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
        {SLIDES.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => setActive(idx)}
            className={`w-3 h-3 rounded-full transition-all ${
              idx === active
                ? 'bg-[#e5bc41] scale-110'
                : 'bg-white/60 hover:bg-white'
            }`}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
