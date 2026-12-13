'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.push('/account');
        router.refresh();
      }, 1500);
    } catch {
      setErrorMsg('Unable to update password.');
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
              <h1 className="text-3xl font-serif text-[#3e454c]">Set New Password</h1>
              <p className="text-xs text-[#6e757c] font-sans">
                Choose a strong password for your account.
              </p>
            </div>

            {done ? (
              <div className="p-6 rounded-xl bg-[#f7f7f7] text-center space-y-2">
                <Check className="w-6 h-6 text-[#3e454c] mx-auto" />
                <p className="text-xs text-[#3e454c] font-sans font-medium">
                  Password updated. Redirecting to your account...
                </p>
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
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                    />
                  </div>

                  <div>
                    <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-widest font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{loading ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </Perspective3DCard>
      </div>
    </div>
  );
}
