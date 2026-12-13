'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Shield, Lock, ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useStoreSettings } from '@/components/storefront/StoreSettingsContext';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';

function AdminLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storeSettings = useStoreSettings();
  const nextParam = searchParams.get('next');
  const safeNext =
    nextParam && nextParam.startsWith('/admin') && !nextParam.startsWith('//')
      ? nextParam
      : '/admin';
  const queryError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    queryError === 'unauthorized'
      ? 'Administrator privileges are required to access this portal.'
      : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setErrorMsg(error?.message || 'Invalid administrator credentials.');
        return;
      }

      // Verify server-side admin authorization (app_metadata.role + admin_users allowlist)
      const verifyRes = await fetch('/api/v1/admin/overview', { cache: 'no-store' });
      if (verifyRes.status === 401 || verifyRes.status === 403) {
        await supabase.auth.signOut();
        setErrorMsg('Access denied. This account does not have administrator privileges.');
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMsg('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7f7] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#6e757c] hover:text-[#3e454c] font-sans"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Storefront</span>
        </Link>

        <Perspective3DCard
          maxTilt={3}
          scaleOnHover={1.005}
          glareOpacity={0.1}
          className="rounded-[15px] shadow-[0_24px_50px_-14px_rgba(62,69,76,0.16)]"
        >
          <div className="bg-white p-6 sm:p-9 rounded-[15px] border border-[#eaeaea] space-y-6">
            <div className="text-center space-y-2">
              <div className="w-11 h-11 rounded-full bg-[#3e454c] text-[#e5bc41] flex items-center justify-center mx-auto">
                <Shield className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
                {storeSettings.storeName} Operations
              </span>
              <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c]">
                Admin Portal
              </h1>
              <p className="text-xs text-[#6e757c] font-sans">
                Authorized personnel only. Customer accounts are not permitted.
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
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                />
              </div>

              <div>
                <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                  Password
                </label>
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
                <span>{loading ? 'Verifying...' : 'Sign In to Admin'}</span>
              </button>
            </form>
          </div>
        </Perspective3DCard>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f7f7f7]" />}>
      <AdminLoginContent />
    </Suspense>
  );
}
