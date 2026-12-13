import React from 'react';
import type { Metadata } from 'next';
import { Truck, RotateCcw, ShieldCheck, Gift } from 'lucide-react';
import { getPublicStoreSettings } from '@/lib/data/storeSettings';
import { getProductionSiteUrl } from '@/lib/constants';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  const canonicalUrl = `${getProductionSiteUrl()}/shipping-returns`;
  const description =
    'Global express shipping schedules, duties, and our return & exchange policy.';

  return {
    title: 'Shipping & Returns | Client Service',
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title: 'Shipping & Returns | Client Service',
      description,
    },
  };
}

const DESTINATIONS = [
  {
    country: 'United States (USA)',
    status: 'Express Air Available',
    desc: 'Shipping times and carrier options are confirmed at checkout.',
  },
  {
    country: 'United Kingdom (UK)',
    status: 'Express Air Available',
    desc: 'Shipping times and carrier options are confirmed at checkout.',
  },
  {
    country: 'United Arab Emirates (UAE)',
    status: 'Express Air Available',
    desc: 'Shipping times and carrier options are confirmed at checkout.',
  },
  {
    country: 'Canada',
    status: 'Express Air Available',
    desc: 'Shipping times and carrier options are confirmed at checkout.',
  },
];

export default async function ShippingReturnsPage() {
  const settings = await getPublicStoreSettings();
  return (
    <div className="bg-[#f7f7f7] text-[#3e454c] pb-20 space-y-14">
      {/* 1. Editorial Header */}
      <section className="bg-white border-b border-[#eaeaea] py-14 md:py-20">
        <div className="container mx-auto px-4 md:px-8 max-w-3xl text-center space-y-3">
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#e5bc41] bg-[#3e454c] px-3.5 py-1 rounded-full font-sans font-semibold inline-block">
            Client Logistics &amp; Care
          </span>
          <h1 className="text-3xl md:text-5xl font-serif text-[#3e454c] tracking-tight font-normal">
            Shipping &amp; Returns
          </h1>
          <p className="text-xs md:text-sm text-[#6e757c] font-sans leading-relaxed max-w-lg mx-auto">
            International express dispatch, signature archival packaging, and 14-day return assistance.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 max-w-5xl space-y-14">
        {/* 2. 3D International Delivery Matrix */}
        <section className="space-y-6">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#e2e5e8]">
            <Truck className="w-4 h-4 text-[#e5bc41]" />
            <h2 className="text-xl md:text-2xl font-serif text-[#3e454c]">
              International Delivery Matrix
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#6e757c] leading-relaxed font-sans">
            Orders are dispatched via premier express air courier to our primary international destinations: the United States, United Kingdom, United Arab Emirates, and Canada.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs font-sans">
            {DESTINATIONS.map((dest) => (
              <Perspective3DCard
                key={dest.country}
                maxTilt={5}
                scaleOnHover={1.015}
                glareOpacity={0.12}
                className="rounded-[15px] shadow-[0_16px_36px_-14px_rgba(62,69,76,0.12)]"
              >
                <div className="p-6 rounded-[15px] bg-white border border-[#eaeaea] space-y-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-base text-[#3e454c]">
                      {dest.country}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#3e454c] text-[#e5bc41] text-[10px] font-semibold">
                      {dest.status}
                    </span>
                  </div>
                  <p className="text-[#6e757c] leading-relaxed">{dest.desc}</p>
                </div>
              </Perspective3DCard>
            ))}
          </div>
        </section>

        {/* 3. 3D Signature Packaging */}
        <Perspective3DCard
          maxTilt={3}
          scaleOnHover={1.005}
          glareOpacity={0.1}
          className="rounded-[15px] shadow-[0_20px_44px_-14px_rgba(62,69,76,0.16)]"
        >
          <section className="p-7 md:p-10 rounded-[15px] bg-[#3e454c] text-white grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-2.5">
              <div className="flex items-center gap-2 text-[#e5bc41] text-[10px] uppercase tracking-[0.2em] font-sans font-semibold">
                <Gift className="w-3.5 h-3.5" />
                <span>Packaging Standard</span>
              </div>
              <h3 className="font-serif text-2xl md:text-3xl text-white">
                Signature Luxury Presentation
              </h3>
              <p className="text-xs sm:text-sm text-white/80 font-sans leading-relaxed">
                Every creation is wrapped in protective acid-free tissue paper, housed in a structured hard-box container, and accompanied by a woven protective dust bag for archival storage.
              </p>
            </div>
            <div className="md:col-span-4 text-center p-5 bg-white/10 backdrop-blur-xs rounded-xl border border-white/15 text-xs font-sans text-white space-y-1.5">
              <ShieldCheck className="w-6 h-6 text-[#e5bc41] mx-auto mb-1" />
              <span className="font-semibold block">Gift-Ready Dispatch</span>
              <span className="text-white/75 text-[11px] block">
                Invoices excluded from gift parcel
              </span>
            </div>
          </section>
        </Perspective3DCard>

        {/* 4. 3D Returns & Exchanges Policy */}
        <Perspective3DCard
          maxTilt={2}
          scaleOnHover={1.003}
          glareOpacity={0.08}
          className="rounded-[15px] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.12)]"
        >
          <section className="p-7 md:p-10 rounded-[15px] bg-white border border-[#eaeaea] space-y-6">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#eaeaea]">
              <RotateCcw className="w-4 h-4 text-[#e5bc41]" />
              <h2 className="text-xl md:text-2xl font-serif text-[#3e454c]">
                14-Day Return &amp; Exchange Policy
              </h2>
            </div>

            <div className="space-y-4 text-xs sm:text-sm font-sans text-[#6e757c] leading-relaxed">
              <p>
                We want you to be entirely confident in your selection. We provide a 14-day return and exchange window starting from the date of confirmed delivery.
              </p>
              <div className="space-y-2">
                <h4 className="font-semibold text-[#3e454c] uppercase text-[10px] tracking-wider">
                  Conditions for Acceptance:
                </h4>
                <ul className="list-disc list-inside space-y-1.5 pl-1">
                  <li>Items must be unworn, undamaged, and in pristine original condition with all tags intact.</li>
                  <li>Footwear must be tested indoors on clean carpeted surfaces to prevent outsole marking.</li>
                  <li>All original protective packaging, dust bags, and presentation boxes must be returned.</li>
                </ul>
              </div>
              <div className="space-y-2 pt-2">
                <h4 className="font-semibold text-[#3e454c] uppercase text-[10px] tracking-wider">
                  Initiating a Return or Exchange:
                </h4>
                <p>
                  {settings.contactEmail ? (
                    <>
                      Reach out to our client care team via email at{' '}
                      <strong className="text-[#3e454c]">{settings.contactEmail}</strong> or contact
                      our WhatsApp concierge with your order number.
                    </>
                  ) : (
                    <>
                      Reach out to our client care team via our WhatsApp concierge (
                      <strong className="text-[#3e454c]">{settings.whatsappNumber}</strong>) with
                      your order number.
                    </>
                  )}
                </p>
              </div>
            </div>
          </section>
        </Perspective3DCard>
      </div>
    </div>
  );
}
