import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Shield, Sparkles, Feather, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getPublicStoreSettings } from '@/lib/data/storeSettings';
import { getProductionSiteUrl } from '@/lib/constants';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicStoreSettings();
  const siteUrl = getProductionSiteUrl();
  const canonicalUrl = `${siteUrl}/about`;
  const description =
    settings.storeDescription ||
    "Understated silhouettes, deliberate craftsmanship, and timeless design across women's leather goods and footwear.";

  return {
    title: 'About Us | Modern Quiet Luxury',
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title: 'About Us | Modern Quiet Luxury',
      description,
    },
  };
}

export default async function AboutPage() {
  const settings = await getPublicStoreSettings();
  return (
    <div className="bg-[#f7f7f7] text-[#3e454c] pb-20 space-y-16 md:space-y-20">
      {/* 1. Editorial Header */}
      <section className="bg-white border-b border-[#eaeaea] py-14 md:py-20">
        <div className="container mx-auto px-4 md:px-8 max-w-3xl text-center space-y-4">
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#e5bc41] bg-[#3e454c] px-3.5 py-1 rounded-full font-sans font-semibold inline-block">
            Our Philosophy
          </span>
          <h1 className="text-4xl md:text-5xl font-serif text-[#3e454c] tracking-tight font-normal">
            The Discipline of Restraint
          </h1>
          <p className="text-sm md:text-base font-sans text-[#6e757c] max-w-xl mx-auto leading-relaxed">
            {settings.storeName} was established with a clear commitment: to create enduring wardrobe foundations that prioritize architectural line, tactile material quality, and quiet confidence over conspicuous branding.
          </p>
        </div>
      </section>

      {/* 2. 3D Visual Storytelling Section */}
      <section className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <Perspective3DCard
              maxTilt={6}
              scaleOnHover={1.015}
              glareOpacity={0.14}
              className="rounded-[15px] shadow-[0_24px_50px_-14px_rgba(62,69,76,0.18)]"
            >
              <div className="relative aspect-[4/4.6] rounded-[15px] overflow-hidden bg-white p-3">
                <div className="relative w-full h-full rounded-[10px] overflow-hidden">
                  <Image
                    src="/images/categories/category-handbags.jpg"
                    alt={`${settings.storeName} design process`}
                    fill
                    className="object-cover object-center"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
              </div>
            </Perspective3DCard>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <Perspective3DCard
              maxTilt={3}
              scaleOnHover={1.005}
              glareOpacity={0.08}
              className="rounded-[15px] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.12)]"
            >
              <div className="bg-white p-7 md:p-10 rounded-[15px] border border-[#eaeaea] space-y-5">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#e5bc41] bg-[#3e454c] px-3 py-1 rounded-full font-sans font-semibold inline-block">
                  Design Architecture
                </span>
                <h2 className="text-2xl md:text-3xl font-serif text-[#3e454c] leading-snug">
                  Every detail considered, nothing superfluous added.
                </h2>
                <p className="text-sm font-sans text-[#6e757c] leading-relaxed">
                  We design each piece around the rhythms of the modern woman&apos;s day. From the balance of a stiletto heel to the structured grain of an everyday tote, our pieces are tested for proportion, comfort, and longevity.
                </p>
                <p className="text-sm font-sans text-[#6e757c] leading-relaxed">
                  By focusing on refined neutrals&mdash;deep black, warm cognac, camel, and cream&mdash;our collections transcend seasonal trend cycles, becoming staples you reach for season after season.
                </p>
              </div>
            </Perspective3DCard>
          </div>
        </div>
      </section>

      {/* 3. Italian Leather Craftsmanship 3D Feature */}
      <section className="container mx-auto px-4 md:px-8 max-w-6xl">
        <Perspective3DCard
          maxTilt={3}
          scaleOnHover={1.005}
          glareOpacity={0.1}
          className="rounded-[15px] shadow-[0_22px_50px_-15px_rgba(62,69,76,0.16)]"
        >
          <div className="bg-[#3e454c] text-white rounded-[15px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 p-8 md:p-12 space-y-5">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#e5bc41] font-sans font-semibold block">
                Atelier Craftsmanship
              </span>
              <h2 className="text-2xl md:text-4xl font-serif font-normal leading-snug text-white">
                Tactile Italian calfskin &amp; hand-finished hardware.
              </h2>
              <p className="text-xs sm:text-sm text-white/80 font-sans leading-relaxed">
                Every seam, edge paint, and brushed gold clasp is inspected by master leather artisans to ensure quiet durability and effortless poise.
              </p>
              <div className="pt-1">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#e5bc41] hover:bg-[#d8af34] text-[#3e454c] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors"
                >
                  <span>Speak With Concierge</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6 relative aspect-[4/3] w-full h-full min-h-[260px]">
              <Image
                src="/images/editorial/studio-creed-leather.jpg"
                alt="Italian calfskin leather craftsmanship"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-center"
              />
            </div>
          </div>
        </Perspective3DCard>
      </section>

      {/* 4. Three 3D Pillars */}
      <section className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#6e757c] font-sans font-semibold block">
            Brand Principles
          </span>
          <h3 className="text-2xl md:text-3xl font-serif text-[#3e454c]">
            Crafted for Longevity
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Shield,
              title: 'Premium Materials',
              desc: 'Sourced grain leathers, buttery suedes, and reinforced structural lining selected for wear resistance, graceful aging, and tactile softness.',
            },
            {
              icon: Feather,
              title: 'Ergonomic Precision',
              desc: 'Calibrated arch distributions, cushioned insoles, and lightweight bag constructions that provide ease throughout long days.',
            },
            {
              icon: Sparkles,
              title: 'Understated Luxury',
              desc: 'No conspicuous logos or loud hardware. The luxury of our pieces is experienced through precision stitching, refined finish, and silhouette.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Perspective3DCard
                key={pillar.title}
                maxTilt={6}
                scaleOnHover={1.02}
                glareOpacity={0.14}
                className="rounded-[15px] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.12)]"
              >
                <div className="p-7 rounded-[15px] bg-white border border-[#eaeaea] space-y-3.5 h-full">
                  <div className="w-10 h-10 rounded-full bg-[#3e454c] flex items-center justify-center text-[#e5bc41]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h4 className="font-serif text-xl text-[#3e454c]">
                    {pillar.title}
                  </h4>
                  <p className="text-xs text-[#6e757c] font-sans leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </Perspective3DCard>
            );
          })}
        </div>
      </section>

      {/* 5. Explore Collections CTA */}
      <section className="container mx-auto px-4 md:px-8 text-center max-w-xl pt-2">
        <h3 className="text-2xl font-serif text-[#3e454c] mb-3">
          Explore the Collection
        </h3>
        <p className="text-xs font-sans text-[#6e757c] mb-6">
          Discover our curated range of handbags, heels, loafers, and resort sandals.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/shop/woman-handbags"
            className="px-6 py-3 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-[0.15em] font-semibold rounded-lg transition-colors"
          >
            Handbags
          </Link>
          <Link
            href="/shop/woman-sandals"
            className="px-6 py-3 border border-[#e2e5e8] bg-white text-[#3e454c] text-xs font-sans uppercase tracking-[0.15em] font-semibold rounded-lg hover:bg-[#e5bc41] transition-colors"
          >
            Sandals
          </Link>
        </div>
      </section>
    </div>
  );
}
