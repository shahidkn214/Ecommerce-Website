'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/auth/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setSent(true);
    } catch {
      setErrorMsg('Unable to send reset instructions right now.');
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
                Password Recovery
              </span>
              <h1 className="text-3xl font-serif text-[#3e454c]">Reset Password</h1>
              <p className="text-xs text-[#6e757c] font-sans">
                Enter your email to receive a password reset link.
              </p>
            </div>

            {sent ? (
              <div className="p-6 rounded-xl bg-[#f7f7f7] border border-[#eaeaea] text-center space-y-3">
                <div className="w-10 h-10 rounded-full bg-[#3e454c] text-[#e5bc41] flex items-center justify-center mx-auto">
                  <Check className="w-5 h-5" />
                </div>
                <p className="text-xs text-[#6e757c] font-sans leading-relaxed">
                  If an account exists for <strong>{email}</strong>, a password reset link has been sent.
                </p>
                <Link
                  href="/auth/login"
                  className="inline-block text-xs font-semibold text-[#3e454c] underline underline-offset-2"
                >
                  Return to Sign In
                </Link>
              </div>
            ) : (
              <>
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

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-widest font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{loading ? 'Sending...' : 'Send Reset Link'}</span>
                  </button>
                </form>

                <div className="pt-4 border-t border-[#eaeaea] text-center text-xs text-[#6e757c] font-sans">
                  <Link href="/auth/login" className="text-[#3e454c] font-semibold underline underline-offset-2">
                    Back to Sign In
                  </Link>
                </div>
              </>
            )}
          </div>
        </Perspective3DCard>
      </div>
    </div>
  );
}
