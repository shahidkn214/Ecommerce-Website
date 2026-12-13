'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log only non-sensitive error digest/reference
    console.error(
      '[Storefront ErrorBoundary]',
      error?.digest ? `digest:${error.digest}` : 'Unexpected runtime error'
    );
  }, [error]);

  return (
    <main className="min-h-[70vh] flex flex-col justify-center items-center px-4 py-16 text-center bg-[#f7f7f7] text-[#3e454c]">
      <div className="max-w-md w-full mx-auto p-6 sm:p-8 bg-white border border-[#eaeaea] rounded-[15px] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.12)] space-y-4">
        <span className="text-[10px] uppercase tracking-[0.22em] text-[#e5bc41] bg-[#3e454c] px-3 py-1 rounded-full font-sans font-semibold inline-block">
          Temporary Interruption
        </span>
        <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c] font-normal">
          Something Went Wrong
        </h1>
        <p className="text-xs sm:text-sm font-sans text-[#6e757c] leading-relaxed">
          We encountered an unexpected issue while loading this page. Please try again or return to the storefront.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 border border-[#e2e5e8] bg-[#f7f7f7] hover:bg-white text-[#3e454c] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
