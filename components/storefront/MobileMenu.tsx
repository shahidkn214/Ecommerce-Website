'use client';

import React from 'react';
import Link from 'next/link';
import { X, MessageCircle, Globe, ChevronRight } from 'lucide-react';
import { BRAND_CONFIG } from '@/lib/constants';
import { useStoreSettings } from './StoreSettingsContext';
import type { NavCategoryItem } from '@/lib/data/navCategories';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCurrencySelector: () => void;
  activeCountryName?: string;
  activeCurrencyCode?: string;
  isAuthenticated?: boolean;
  headerCategories?: NavCategoryItem[];
}

export function MobileMenu({
  isOpen,
  onClose,
  onOpenCurrencySelector,
  activeCountryName = 'United States',
  activeCurrencyCode = 'USD',
  isAuthenticated = false,
  headerCategories = [],
}: MobileMenuProps) {
  const storeSettings = useStoreSettings();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        className="relative z-50 w-full max-w-xs bg-brand-alabaster h-full shadow-2xl flex flex-col justify-between p-5 sm:p-6 overflow-y-auto animate-in slide-in-from-left duration-300"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Menu"
      >
        {/* Top Header */}
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-brand-border">
            <Link
              href="/"
              onClick={onClose}
              className="text-xl sm:text-2xl font-serif text-brand-onyx tracking-tight-luxury font-medium"
            >
              {storeSettings.storeName || BRAND_CONFIG.name}
            </Link>
            <button
              onClick={onClose}
              className="p-2 text-brand-muted hover:text-brand-onyx transition-colors rounded-full"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary Navigation Links */}
          <nav className="py-5 space-y-3">
            <Link
              href="/"
              onClick={onClose}
              className="flex items-center justify-between py-1.5 text-base font-serif text-brand-onyx hover:text-brand-gold transition-colors"
            >
              <span>Home</span>
              <ChevronRight className="w-4 h-4 text-brand-muted" />
            </Link>

            {headerCategories.length > 0 && (
              <div className="pt-3 border-t border-brand-border space-y-2">
                <span className="block text-[10px] uppercase tracking-widest-luxury text-brand-muted font-sans font-semibold mb-1">
                  Categories
                </span>
                {headerCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/shop/${cat.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-between py-1.5 text-base font-serif text-brand-onyx hover:text-brand-gold transition-colors"
                  >
                    <span>{cat.name}</span>
                    <ChevronRight className="w-4 h-4 text-brand-muted" />
                  </Link>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-brand-border space-y-3">
              <span className="block text-[10px] uppercase tracking-widest-luxury text-brand-muted font-sans font-semibold mb-1">
                The Maison
              </span>
              <Link
                href="/about"
                onClick={onClose}
                className="block text-sm font-sans text-brand-charcoal hover:text-brand-gold py-1"
              >
                About Our Craft
              </Link>
              <Link
                href="/shipping-returns"
                onClick={onClose}
                className="block text-sm font-sans text-brand-charcoal hover:text-brand-gold py-1"
              >
                Shipping & Returns
              </Link>
              <Link
                href="/contact"
                onClick={onClose}
                className="block text-sm font-sans text-brand-charcoal hover:text-brand-gold py-1"
              >
                Contact & Client Service
              </Link>
            </div>

            <div className="pt-4 border-t border-brand-border space-y-2.5">
              <span className="block text-[10px] uppercase tracking-widest-luxury text-brand-muted font-sans font-semibold mb-1">
                Client Account
              </span>
              {isAuthenticated ? (
                <Link
                  href="/account"
                  onClick={onClose}
                  className="block text-sm font-sans font-medium text-brand-onyx hover:text-brand-gold py-1"
                >
                  Account
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    onClick={onClose}
                    className="block text-sm font-sans font-medium text-brand-onyx hover:text-brand-gold py-1"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={onClose}
                    className="block text-sm font-sans font-medium text-brand-onyx hover:text-brand-gold py-1"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>

        {/* Bottom Drawer Actions */}
        <div className="pt-6 border-t border-brand-border space-y-3">
          {/* Currency Trigger in Mobile Menu */}
          <button
            onClick={() => {
              onClose();
              onOpenCurrencySelector();
            }}
            className="w-full flex items-center justify-between p-3 rounded-lg bg-brand-cashmere/60 border border-brand-border text-xs text-brand-charcoal"
          >
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-brand-gold" />
              <span>Ship to: <strong>{activeCountryName}</strong> ({activeCurrencyCode})</span>
            </div>
            <span className="text-brand-gold font-medium">Change</span>
          </button>

          {/* WhatsApp VIP Concierge Action */}
          <a
            href="https://wa.me/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 p-3 rounded-lg bg-brand-onyx text-white text-xs font-sans uppercase tracking-widest-luxury hover:bg-brand-charcoal transition-colors shadow-sm"
          >
            <MessageCircle className="w-4 h-4 text-brand-gold" />
            <span>VIP WhatsApp Concierge</span>
          </a>
        </div>
      </div>
    </div>
  );
}
