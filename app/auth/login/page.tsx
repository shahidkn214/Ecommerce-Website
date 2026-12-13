'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';
import { useCart } from '@/components/storefront/CartContext';
import { useWishlist } from '@/components/storefront/WishlistContext';
import { useStoreSettings } from '@/components/storefront/StoreSettingsContext';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storeSettings = useStoreSettings();
  const nextUrl = searchParams.get('next');
  const safeNext = nextUrl && nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/account';

  const { refreshCart } = useCart();
  const { refreshWishlist } = useWishlist();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      // Merge any guest cart items into the authenticated customer's Supabase cart
      try {
        const raw = localStorage.getItem('maison_cart_items');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            await fetch('/api/v1/cart/merge', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ items: parsed }),
            });
            localStorage.removeItem('maison_cart_items');
          }
        }
      } catch {
        // Non-blocking cart merge
      }

      await Promise.all([refreshCart(), refreshWishlist()]);
      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMsg('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#f7f7f7] min-h-[80vh] flex items-center justify-center py-14 px-4">
      <div className="w-full max-w-md">
        <Perspective3DCard
          maxTilt={3}
          scaleOnHover={1.005}
          glareOpacity={0.1}
          className="rounded-[15px] shadow-[0_24px_50px_-14px_rgba(62,69,76,0.16)]"
        >
          <div className="bg-white p-8 md:p-10 rounded-[15px] border border-[#eaeaea] space-y-6">
            <div className="text-center space-y-2">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#e5bc41] bg-[#3e454c] px-3 py-1 rounded-full font-sans font-semibold inline-block">
                Client Portal
              </span>
              <h1 className="text-3xl font-serif text-[#3e454c]">Sign In</h1>
              <p className="text-xs text-[#6e757c] font-sans">
                Access your saved pieces, addresses, and order history.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-sans">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[#3e454c] font-semibold uppercase text-[10px] tracking-wider">
                    Password
                  </label>
                  <Link
                    href="/auth/forgot-password"
                    className="text-[11px] text-[#6e757c] hover:text-[#3e454c] underline underline-offset-2"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-widest font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{loading ? 'Signing In...' : 'Sign In'}</span>
              </button>
            </form>

            <div className="pt-4 border-t border-[#eaeaea] text-center text-xs text-[#6e757c] font-sans">
              New to {storeSettings.storeName}?{' '}
              <Link
                href="/auth/register"
                className="text-[#3e454c] font-semibold underline underline-offset-2 inline-flex items-center gap-1"
              >
                Create Account <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </Perspective3DCard>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#f7f7f7]" />}>
      <LoginFormContent />
    </Suspense>
  );
}
