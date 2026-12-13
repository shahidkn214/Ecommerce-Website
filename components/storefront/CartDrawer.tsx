'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from './CartContext';
import { useCurrency } from './CurrencyContext';

export function CartDrawer() {
  const {
    items,
    totalQuantity,
    formattedSubtotal,
    isCartOpen,
    isLoading,
    cartError,
    closeCart,
    updateQuantity,
    removeItem,
  } = useCart();
  const { activeCurrency } = useCurrency();

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end animate-in fade-in duration-200">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={closeCart}
        aria-hidden="true"
      />

      <div
        className="relative z-50 w-full max-w-md bg-[#f7f7f7] h-full shadow-2xl flex flex-col justify-between p-4 sm:p-6 md:p-8 animate-in slide-in-from-right duration-300"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag"
      >
        {/* Header */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between pb-5 border-b border-[#e2e5e8]">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#3e454c]" strokeWidth={1.5} />
              <h2 className="text-xl font-serif text-[#3e454c] font-medium">
                Shopping Bag ({totalQuantity})
              </h2>
            </div>
            <button
              onClick={closeCart}
              className="p-1.5 text-[#6e757c] hover:text-[#3e454c] transition-colors rounded-full"
              aria-label="Close shopping bag"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {cartError && (
            <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-sans">
              {cartError}
            </div>
          )}

          {/* Items List */}
          <div className="py-6 overflow-y-auto flex-1 pr-1">
            {items.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-white border border-[#e2e5e8] flex items-center justify-center mx-auto text-[#6e757c]">
                  <ShoppingBag className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <h3 className="text-lg font-serif text-[#3e454c]">
                  Your Shopping Bag is Empty
                </h3>
                <p className="text-xs text-[#6e757c] font-sans max-w-xs mx-auto leading-relaxed">
                  Explore our handbags, shoes, and sandals collections to add pieces to your bag.
                </p>
                <div className="pt-4">
                  <Link
                    href="/shop/woman-handbags"
                    onClick={closeCart}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3e454c] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg hover:bg-[#2d3339] transition-colors"
                  >
                    <span>Explore Collection</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex gap-4 p-3.5 rounded-[12px] bg-white border border-[#eaeaea] shadow-xs"
                  >
                    <Link
                      href={`/product/${item.productSlug}`}
                      onClick={closeCart}
                      className="relative w-16 h-20 rounded-lg overflow-hidden bg-[#f7f7f7] shrink-0"
                    >
                      {item.primaryImage && (
                        <Image
                          src={item.primaryImage}
                          alt={item.productTitle}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      )}
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/product/${item.productSlug}`}
                            onClick={closeCart}
                            className="text-sm font-serif text-[#3e454c] hover:underline truncate"
                          >
                            {item.productTitle}
                          </Link>
                          <button
                            onClick={() => removeItem(item.variantId)}
                            disabled={isLoading}
                            className="p-1 text-[#6e757c] hover:text-red-600 transition-colors"
                            aria-label={`Remove ${item.productTitle}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] text-[#6e757c] font-sans mt-0.5">
                          {item.colorName} &bull; {item.sizeValue}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="inline-flex items-center border border-[#e2e5e8] rounded bg-[#f7f7f7]">
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                            className="p-2 text-[#3e454c] hover:bg-white transition-colors disabled:opacity-40"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-sans font-semibold text-[#3e454c]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isLoading || item.quantity >= item.availableStock}
                            onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                            className="p-2 text-[#3e454c] hover:bg-white transition-colors disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-xs font-sans font-semibold text-[#3e454c]">
                          {item.formattedLineTotal}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Subtotal & Checkout CTA */}
        {items.length > 0 && (
          <div className="pt-5 border-t border-[#e2e5e8] space-y-4">
            <div className="flex items-center justify-between text-sm font-sans">
              <span className="text-[#6e757c]">
                Subtotal ({activeCurrency.currencyCode})
              </span>
              <span className="font-semibold text-[#3e454c] text-base">
                {formattedSubtotal}
              </span>
            </div>
            <p className="text-[11px] text-[#6e757c] font-sans">
              International shipping &amp; duties calculated at checkout.
            </p>
            <Link
              href="/checkout"
              onClick={closeCart}
              className="w-full py-3.5 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
