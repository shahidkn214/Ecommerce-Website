'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BRAND_CONFIG } from '@/lib/constants';
import { useStoreSettings } from './StoreSettingsContext';
import type { NavCategoryItem } from '@/lib/data/navCategories';

interface FooterProps {
  footerCategories?: NavCategoryItem[];
}

export function Footer({ footerCategories = [] }: FooterProps) {
  const storeSettings = useStoreSettings();
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setIsSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="bg-[#3e454c] text-white pt-14 pb-10">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          {/* Brand */}
          <div className="md:col-span-4 space-y-3">
            <Link
              href="/"
              className="text-xl font-serif text-white tracking-[0.2em] uppercase font-normal block"
            >
              {storeSettings.storeName || BRAND_CONFIG.name}
            </Link>
            <p className="text-xs text-white/75 font-sans leading-relaxed max-w-sm">
              {storeSettings.storeDescription || BRAND_CONFIG.description}
            </p>
            {(storeSettings.contactEmail || storeSettings.contactPhone) && (
              <div className="text-[11px] text-white/65 font-sans space-y-0.5 pt-1">
                {storeSettings.contactEmail && <p>{storeSettings.contactEmail}</p>}
                {storeSettings.contactPhone && <p>{storeSettings.contactPhone}</p>}
              </div>
            )}
          </div>

          {/* Dynamic Footer Categories OR Client Portal */}
          <div className="md:col-span-2 md:col-start-6 space-y-3">
            {footerCategories.length > 0 ? (
              <>
                <h5 className="text-xs uppercase tracking-wider text-[#e5bc41] font-sans font-semibold">
                  Collections
                </h5>
                <ul className="space-y-2 text-xs text-white/80 font-sans">
                  {footerCategories.map((cat) => (
                    <li key={cat.id}>
                      <Link href={`/shop/${cat.slug}`} className="hover:text-[#e5bc41] transition-colors">
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <h5 className="text-xs uppercase tracking-wider text-[#e5bc41] font-sans font-semibold">
                  Client Portal
                </h5>
                <ul className="space-y-2 text-xs text-white/80 font-sans">
                  <li>
                    <Link href="/auth/login" className="hover:text-[#e5bc41] transition-colors">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link href="/auth/register" className="hover:text-[#e5bc41] transition-colors">
                      Create Account
                    </Link>
                  </li>
                  <li>
                    <Link href="/account" className="hover:text-[#e5bc41] transition-colors">
                      My Account
                    </Link>
                  </li>
                </ul>
              </>
            )}
          </div>

          {/* Client Care */}
          <div className="md:col-span-2 space-y-3">
            <h5 className="text-xs uppercase tracking-wider text-[#e5bc41] font-sans font-semibold">
              Client Care
            </h5>
            <ul className="space-y-2 text-xs text-white/80 font-sans">
              <li>
                <Link href="/shipping-returns" className="hover:text-[#e5bc41] transition-colors">
                  Shipping &amp; Returns
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#e5bc41] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#e5bc41] transition-colors">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="md:col-span-3 space-y-3">
            <h5 className="text-xs uppercase tracking-wider text-[#e5bc41] font-sans font-semibold">
              Newsletter
            </h5>
            {isSubscribed ? (
              <p className="text-xs text-[#e5bc41]">Thank you for subscribing.</p>
            ) : (
              <form onSubmit={handleSubscribe} className="flex w-full">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="flex-1 min-w-0 bg-white text-[#3e454c] text-xs px-3 py-2.5 rounded-l-[2px] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-[#e5bc41] hover:bg-[#d8af34] text-[#3e454c] rounded-r-[2px] transition-colors flex items-center justify-center"
                  aria-label="Submit newsletter subscription"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/70 font-sans">
          <p>&copy; {new Date().getFullYear()} {BRAND_CONFIG.name}. All rights reserved.</p>
          <span>Serving USA, UK, UAE &amp; Canada</span>
        </div>
      </div>
    </footer>
  );
}
