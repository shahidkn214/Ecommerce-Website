'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, Heart, ArrowRight, Trash2 } from 'lucide-react';
import { useWishlist } from './WishlistContext';
import { useCurrency } from './CurrencyContext';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WishlistDrawer({ isOpen, onClose }: WishlistDrawerProps) {
  const { items, removeWishlistItem, clearWishlist } = useWishlist();
  const { formatPrice } = useCurrency();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end animate-in fade-in duration-200">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="relative z-50 w-full max-w-md bg-[#f7f7f7] h-full shadow-2xl flex flex-col justify-between p-4 sm:p-6 md:p-8 animate-in slide-in-from-right duration-300"
        role="dialog"
        aria-modal="true"
        aria-label="Wishlist Drawer"
      >
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-[#e2e5e8]">
            <div className="flex items-center gap-2.5">
              <Heart className="w-5 h-5 text-[#3e454c]" strokeWidth={1.5} />
              <h2 className="text-xl font-serif text-[#3e454c] font-medium">
                Saved Creations ({items.length})
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-[#6e757c] hover:text-[#3e454c] transition-colors rounded-full"
              aria-label="Close wishlist drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="py-6 overflow-y-auto max-h-[calc(100vh-220px)] pr-1">
            {items.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-white border border-[#e2e5e8] flex items-center justify-center mx-auto text-[#6e757c]">
                  <Heart className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <h3 className="text-lg font-serif text-[#3e454c]">
                  Your Wishlist is Empty
                </h3>
                <p className="text-xs text-[#6e757c] font-sans max-w-xs mx-auto leading-relaxed">
                  Save pieces while exploring our handbags, shoes, and sandals collections to review later.
                </p>
                <div className="pt-4">
                  <Link
                    href="/shop/woman-handbags"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3e454c] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg hover:bg-[#2d3339] transition-colors"
                  >
                    <span>Explore Handbags</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 p-3 rounded-xl bg-white border border-[#eaeaea]"
                  >
                    <div className="relative w-16 h-20 rounded-lg overflow-hidden bg-[#f7f7f7] shrink-0">
                      {item.primaryImage && (
                        <Image
                          src={item.primaryImage}
                          alt={item.title}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] uppercase tracking-wider text-[#6e757c] block font-sans">
                        {item.categoryName}
                      </span>
                      <h4 className="text-sm font-serif text-[#3e454c] truncate font-medium">
                        <Link href={`/product/${item.slug}`} onClick={onClose}>
                          {item.title}
                        </Link>
                      </h4>
                      <span className="text-xs text-[#3e454c] font-sans font-semibold">
                        {formatPrice(item.basePriceUsd)}
                      </span>
                    </div>
                    <button
                      onClick={() => removeWishlistItem(item.id)}
                      className="p-2 text-[#6e757c] hover:text-red-600 transition-colors"
                      title="Remove from saved"
                      aria-label={`Remove ${item.title} from wishlist`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {items.length > 0 && (
          <div className="pt-4 border-t border-[#e2e5e8] flex items-center justify-between">
            <button
              onClick={clearWishlist}
              className="text-xs text-[#6e757c] hover:text-[#3e454c] underline underline-offset-4"
            >
              Clear All Saved
            </button>
            <Link
              href="/shop/woman-handbags"
              onClick={onClose}
              className="px-4 py-2 bg-[#3e454c] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg hover:bg-[#2d3339] transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
