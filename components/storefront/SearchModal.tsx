'use client';

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  KeyboardEvent,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight, Loader2 } from 'lucide-react';
import type { ProductCardData } from '@/types/product.types';
import { useCurrency } from './CurrencyContext';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ApiResponse {
  success: boolean;
  data: ProductCardData[];
  meta?: {
    pagination?: {
      totalItems: number;
    };
  };
  error?: string;
}

type SearchState = 'idle' | 'loading' | 'results' | 'empty' | 'error';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter();
  const { formatPrice: formatUsdCurrencyPrice } = useCurrency();

  // ── State ──
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductCardData[]>([]);
  const [state, setState] = useState<SearchState>('idle');
  const [focusedIndex, setFocusedIndex] = useState(-1);

  // ── Refs ──
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─────────────────────────────────────────────────────────────────────────
  // Reset state when modal opens/closes
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setState('idle');
      setFocusedIndex(-1);
      // Auto-focus input after the modal renders
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // ─────────────────────────────────────────────────────────────────────────
  // Keyboard: Escape → close modal
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  // ─────────────────────────────────────────────────────────────────────────
  // Debounced live search
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    // Clear any pending debounce
    if (debounceRef.current) clearTimeout(debounceRef.current);
    // Cancel any in-flight request
    if (abortRef.current) abortRef.current.abort();

    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setState('idle');
      setFocusedIndex(-1);
      return;
    }

    setState('loading');

    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const encoded = encodeURIComponent(trimmed);
        const res = await fetch(
          `/api/v1/products?search=${encoded}&pageSize=8`,
          { signal: controller.signal }
        );

        if (!res.ok) {
          setState('error');
          return;
        }

        const json: ApiResponse = await res.json();

        if (!json.success) {
          setState('error');
          return;
        }

        setResults(json.data);
        setState(json.data.length === 0 ? 'empty' : 'results');
        setFocusedIndex(-1);
        // Reset result refs array size
        resultRefs.current = resultRefs.current.slice(0, json.data.length);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return; // request cancelled — ignore
        setState('error');
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // ─────────────────────────────────────────────────────────────────────────
  // Keyboard navigation inside the results list
  // ─────────────────────────────────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (state !== 'results' || results.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = Math.min(focusedIndex + 1, results.length - 1);
        setFocusedIndex(next);
        resultRefs.current[next]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = Math.max(focusedIndex - 1, -1);
        setFocusedIndex(prev);
        if (prev === -1) {
          inputRef.current?.focus();
        } else {
          resultRefs.current[prev]?.focus();
        }
      } else if (e.key === 'Enter' && focusedIndex >= 0) {
        e.preventDefault();
        const product = results[focusedIndex];
        if (product) {
          router.push(`/product/${product.slug}`);
          onClose();
        }
      }
    },
    [state, results, focusedIndex, router, onClose]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      role="presentation"
    >
      <div
        className="bg-brand-alabaster border border-brand-border rounded-2xl max-w-2xl w-full p-6 md:p-8 shadow-2xl relative max-h-[85vh] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="Search collections"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-brand-muted hover:text-brand-onyx transition-colors rounded-full"
          aria-label="Close search"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Search Header Input */}
        <div className="relative mb-6">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted" />
          <input
            ref={inputRef}
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search handbags, stilettos, slides, materials..."
            aria-label="Search products"
            aria-autocomplete="list"
            aria-controls="search-results"
            aria-activedescendant={
              focusedIndex >= 0 ? `result-${focusedIndex}` : undefined
            }
            className="w-full pl-11 pr-10 py-3.5 bg-white border border-brand-border rounded-xl text-sm font-sans text-brand-onyx placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold focus:ring-1 focus:ring-brand-gold transition-all"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-brand-muted hover:text-brand-onyx"
              aria-label="Clear search"
            >
              Clear
            </button>
          )}
        </div>

        {/* Results / Suggestion Body */}
        <div id="search-results" className="flex-1 overflow-y-auto pr-1" role="listbox">

          {/* ── Idle: show category quick-links ── */}
          {state === 'idle' && (
            <div className="space-y-4">
              <span className="block text-[11px] uppercase tracking-widest-luxury text-brand-muted font-sans font-semibold">
                Explore Core Collections
              </span>
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/shop/woman-handbags"
                  onClick={onClose}
                  className="p-3 bg-brand-cashmere/60 hover:bg-white border border-brand-border rounded-xl text-center transition-colors block"
                >
                  <span className="block text-sm font-serif text-brand-onyx font-medium">Handbags</span>
                  <span className="text-[10px] text-brand-muted font-sans">Totes &amp; Clutches</span>
                </Link>
                <Link
                  href="/shop/woman-sandals"
                  onClick={onClose}
                  className="p-3 bg-brand-cashmere/60 hover:bg-white border border-brand-border rounded-xl text-center transition-colors block"
                >
                  <span className="block text-sm font-serif text-brand-onyx font-medium">Sandals</span>
                  <span className="text-[10px] text-brand-muted font-sans">Slides &amp; Espadrilles</span>
                </Link>
              </div>
            </div>
          )}

          {/* ── Loading ── */}
          {state === 'loading' && (
            <div className="py-12 flex flex-col items-center gap-3 text-brand-muted">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs font-sans">Searching the collection&hellip;</span>
            </div>
          )}

          {/* ── Error ── */}
          {state === 'error' && (
            <div className="py-12 text-center space-y-3">
              <p className="font-serif text-base text-brand-onyx">Search is currently unavailable</p>
              <p className="text-xs text-brand-muted font-sans">
                Browse our collections or{' '}
                <Link
                  href="/contact"
                  onClick={onClose}
                  className="underline underline-offset-2 hover:text-brand-onyx transition-colors"
                >
                  contact us on WhatsApp
                </Link>
                .
              </p>
              <div className="flex justify-center gap-3 pt-2">
                {(['handbags', 'shoes', 'sandals'] as const).map((slug) => (
                  <Link
                    key={slug}
                    href={`/shop/${slug}`}
                    onClick={onClose}
                    className="text-xs font-sans text-brand-charcoal underline underline-offset-2 capitalize hover:text-brand-onyx transition-colors"
                  >
                    {slug}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* ── No results ── */}
          {state === 'empty' && (
            <div className="py-12 text-center text-brand-muted">
              <p className="font-serif text-lg text-brand-onyx mb-1">No pieces matched your search</p>
              <p className="text-xs mb-4">
                Try searching for &quot;Tote&quot;, &quot;Stiletto&quot;, &quot;Slide&quot;, or &quot;Italian Leather&quot;.
              </p>
              <div className="flex justify-center gap-4">
                {(['handbags', 'shoes', 'sandals'] as const).map((slug) => (
                  <Link
                    key={slug}
                    href={`/shop/${slug}`}
                    onClick={onClose}
                    className="text-xs font-sans text-brand-charcoal underline underline-offset-2 capitalize hover:text-brand-onyx transition-colors"
                  >
                    {slug}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* ── Results ── */}
          {state === 'results' && (
            <div className="space-y-3">
              <span className="block text-[11px] uppercase tracking-widest-luxury text-brand-muted font-sans font-semibold mb-2">
                Matching Creations ({results.length})
              </span>
              {results.map((product, idx) => (
                <Link
                  key={product.id}
                  id={`result-${idx}`}
                  href={`/product/${product.slug}`}
                  onClick={onClose}
                  role="option"
                  aria-selected={focusedIndex === idx}
                  ref={(el) => {
                    resultRefs.current[idx] = el;
                  }}
                  className="flex items-center gap-4 p-2.5 rounded-xl hover:bg-white border border-transparent hover:border-brand-border transition-all focus:outline-none focus:bg-white focus:border-brand-border"
                  tabIndex={0}
                  onFocus={() => setFocusedIndex(idx)}
                >
                  {/* Thumbnail */}
                  <div className="relative w-14 h-16 rounded-lg overflow-hidden bg-brand-cashmere shrink-0">
                    {product.primaryImage ? (
                      <Image
                        src={product.primaryImage}
                        alt={product.title}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    ) : (
                      <div className="w-full h-full bg-brand-cashmere" />
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] uppercase tracking-wider text-brand-gold block font-sans">
                      {product.categoryName}
                    </span>
                    <h4 className="text-sm font-serif text-brand-onyx truncate font-medium">
                      {product.title}
                    </h4>
                    <span className="text-xs text-brand-charcoal font-sans font-medium">
                      {formatUsdCurrencyPrice(product.basePriceUsd)}
                    </span>
                  </div>

                  <ArrowRight className="w-4 h-4 text-brand-muted shrink-0" />
                </Link>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
