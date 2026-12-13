'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Lock, Check, ArrowLeft, ShoppingBag, ShieldCheck } from 'lucide-react';
import { useCart } from '@/components/storefront/CartContext';
import { useCurrency } from '@/components/storefront/CurrencyContext';
import { useStoreSettings } from '@/components/storefront/StoreSettingsContext';
import { createClient } from '@/lib/supabase/client';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';
import type { SupportedCountry } from '@/types/currency.types';

interface PreparedOrderResult {
  orderNumber: string;
  persisted: boolean;
  currency: string;
  formattedSubtotal: string;
  formattedShipping: string;
  shippingConfirmed: boolean;
  formattedTotal: string;
  orderStatus: string;
  paymentStatus: string;
}

export default function CheckoutPage() {
  const { items, formattedSubtotal, clearCart } = useCart();
  const { country, activeCurrency } = useCurrency();
  const storeSettings = useStoreSettings();

  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) {
        setIsAuthenticated(Boolean(data.user));
        setAuthChecked(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const subtotalUsd = useMemo(
    () =>
      Math.round(
        (items.reduce((sum, i) => sum + Number(i.unitPriceUsd || 0) * i.quantity, 0) +
          Number.EPSILON) *
          100
      ) / 100,
    [items]
  );

  const guestBlocked = !storeSettings.allowGuestCheckout && authChecked && !isAuthenticated;
  const belowMinimum =
    storeSettings.minimumOrderAmountUsd > 0 &&
    subtotalUsd < storeSettings.minimumOrderAmountUsd;

  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    stateProvince: '',
    postalCode: '',
    countryCode: country as SupportedCountry,
    customerNotes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [preparedOrder, setPreparedOrder] = useState<PreparedOrderResult | null>(null);

  const idempotencyKey = useMemo(() => {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return `chk-${crypto.randomUUID()}`;
    }
    return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || submitting || guestBlocked || belowMinimum) return;

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/v1/checkout/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: {
            email: form.email,
            firstName: form.firstName,
            lastName: form.lastName,
            phone: form.phone,
          },
          shippingAddress: {
            addressLine1: form.addressLine1,
            addressLine2: form.addressLine2 || undefined,
            city: form.city,
            stateProvince: form.stateProvince,
            postalCode: form.postalCode,
            countryCode: form.countryCode,
          },
          currency: activeCurrency.currencyCode,
          items: items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
          customerNotes: form.customerNotes || undefined,
          idempotencyKey,
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMessage(
          json?.error?.message || 'Please check your details and try again.'
        );
        return;
      }

      setPreparedOrder(json.data as PreparedOrderResult);
      await clearCart();
    } catch {
      setErrorMessage('Network error while preparing your order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (preparedOrder) {
    return (
      <div className="bg-[#f7f7f7] min-h-screen py-16 px-4">
        <div className="max-w-xl mx-auto">
          <Perspective3DCard
            maxTilt={3}
            scaleOnHover={1.005}
            glareOpacity={0.1}
            className="rounded-[15px] shadow-[0_24px_50px_-14px_rgba(62,69,76,0.16)]"
          >
            <div className="bg-white p-8 md:p-10 rounded-[15px] border border-[#eaeaea] text-center space-y-5">
              <div className="w-12 h-12 rounded-full bg-[#3e454c] text-[#e5bc41] flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
                Order Prepared &bull; {preparedOrder.orderStatus}
              </span>
              <h1 className="text-3xl font-serif text-[#3e454c]">
                Reference: {preparedOrder.orderNumber}
              </h1>
              <p className="text-xs sm:text-sm text-[#6e757c] font-sans leading-relaxed">
                Your order summary has been verified on the server ({preparedOrder.formattedTotal} {preparedOrder.currency}). Payment gateway processing will open in the next release phase.
              </p>
              <div className="p-4 rounded-xl bg-[#f7f7f7] border border-[#eaeaea] text-xs font-sans text-left space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#6e757c]">Subtotal</span>
                  <span className="font-semibold text-[#3e454c]">{preparedOrder.formattedSubtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6e757c]">Shipping</span>
                  <span className="font-medium text-[#3e454c]">{preparedOrder.formattedShipping}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#e2e5e8]">
                  <span className="font-semibold text-[#3e454c]">Total</span>
                  <span className="font-semibold text-[#3e454c]">{preparedOrder.formattedTotal}</span>
                </div>
              </div>
              <div className="pt-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#3e454c] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg hover:bg-[#2d3339] transition-colors"
                >
                  Return to Storefront
                </Link>
              </div>
            </div>
          </Perspective3DCard>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f7f7f7] min-h-screen py-10 md:py-14">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e2e5e8] pb-4">
          <div>
            <Link
              href="/shop/woman-handbags"
              className="inline-flex items-center gap-1.5 text-xs text-[#6e757c] hover:text-[#3e454c] font-sans mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Continue Shopping</span>
            </Link>
            <h1 className="text-3xl md:text-4xl font-serif text-[#3e454c]">
              Checkout
            </h1>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#6e757c] font-sans">
            <Lock className="w-3.5 h-3.5 text-[#3e454c]" />
            <span>Server-Verified Pricing</span>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="max-w-md mx-auto py-12">
            <div className="bg-white p-8 rounded-[15px] border border-[#eaeaea] text-center space-y-4">
              <ShoppingBag className="w-8 h-8 text-[#6e757c] mx-auto" strokeWidth={1.5} />
              <h2 className="text-xl font-serif text-[#3e454c]">Your Bag is Empty</h2>
              <p className="text-xs text-[#6e757c] font-sans">
                Add pieces to your shopping bag before proceeding to checkout.
              </p>
              <Link
                href="/shop/woman-handbags"
                className="inline-block px-6 py-3 bg-[#3e454c] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg"
              >
                Browse Handbags
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Shipping & Contact Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 bg-white p-4 sm:p-6 md:p-8 rounded-[15px] border border-[#eaeaea] shadow-xs space-y-6 text-xs font-sans"
            >
              <h2 className="text-xl font-serif text-[#3e454c]">
                Client &amp; Delivery Details
              </h2>

              {guestBlocked && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
                  <p className="font-semibold">Account Sign-In Required</p>
                  <p>
                    Guest checkout is currently disabled. Please sign in to your account to
                    complete your order.
                  </p>
                  <Link
                    href="/auth/login?next=/checkout"
                    className="inline-block px-4 py-2 bg-[#3e454c] text-[#e5bc41] text-[11px] uppercase tracking-wider font-semibold rounded-lg"
                  >
                    Sign In to Continue
                  </Link>
                </div>
              )}

              {belowMinimum && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                  Minimum order amount is{' '}
                  <strong>${storeSettings.minimumOrderAmountUsd.toFixed(2)} USD</strong>. Your
                  current merchandise subtotal is{' '}
                  <strong>${subtotalUsd.toFixed(2)} USD</strong>.
                </div>
              )}

              {errorMessage && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700">
                  {errorMessage}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
                <div>
                  <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                    Last Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
                <div>
                  <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={form.addressLine1}
                  onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                  className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
                <div>
                  <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                    State / Province
                  </label>
                  <input
                    type="text"
                    required
                    value={form.stateProvince}
                    onChange={(e) => setForm({ ...form, stateProvince: e.target.value })}
                    className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  />
                </div>
                <div>
                  <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                    Destination Country
                  </label>
                  <select
                    value={form.countryCode}
                    onChange={(e) =>
                      setForm({ ...form, countryCode: e.target.value as SupportedCountry })
                    }
                    className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                  >
                    <option value="US">United States</option>
                    <option value="GB">United Kingdom</option>
                    <option value="AE">United Arab Emirates</option>
                    <option value="CA">Canada</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || guestBlocked || belowMinimum}
                className="w-full py-3.5 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-widest font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                {submitting ? 'Preparing Order...' : 'Prepare Order Summary'}
              </button>
            </form>

            {/* Right: Order Summary */}
            <div className="lg:col-span-5 lg:sticky lg:top-28 bg-white p-4 sm:p-6 md:p-8 rounded-[15px] border border-[#eaeaea] shadow-xs space-y-5">
              <h2 className="text-xl font-serif text-[#3e454c]">Order Summary</h2>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.variantId} className="flex items-center gap-3 text-xs font-sans">
                    <div className="relative w-12 h-14 rounded bg-[#f7f7f7] overflow-hidden shrink-0">
                      {item.primaryImage && (
                        <Image
                          src={item.primaryImage}
                          alt={item.productTitle}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-sm text-[#3e454c] truncate">
                        {item.productTitle}
                      </p>
                      <p className="text-[#6e757c]">
                        {item.colorName} &bull; {item.sizeValue} &times; {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-[#3e454c]">
                      {item.formattedLineTotal}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#eaeaea] space-y-2 text-xs font-sans">
                <div className="flex justify-between text-[#6e757c]">
                  <span>Subtotal ({activeCurrency.currencyCode})</span>
                  <span className="font-semibold text-[#3e454c]">{formattedSubtotal}</span>
                </div>
                <div className="flex justify-between text-[#6e757c]">
                  <span>Shipping</span>
                  <span>Confirmed prior to payment</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#f7f7f7] border border-[#eaeaea] flex items-center gap-2.5 text-[11px] text-[#6e757c] font-sans">
                <ShieldCheck className="w-4 h-4 text-[#3e454c] shrink-0" />
                <span>All prices and stock are verified server-side.</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
