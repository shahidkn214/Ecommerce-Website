'use client';

import React, { useState, useEffect, useRef, useCallback, KeyboardEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Heart, ShoppingBag, Menu, User, X, Loader2, ArrowRight } from 'lucide-react';
import { BRAND_CONFIG, SUPPORTED_COUNTRIES } from '@/lib/constants';
import { useStoreSettings } from './StoreSettingsContext';
import type { ProductCardData } from '@/types/product.types';
import { CurrencySelectorModal } from './CurrencySelector';
import { MobileMenu } from './MobileMenu';
import { useCurrency } from './CurrencyContext';
import { createClient } from '@/lib/supabase/client';
import type { NavCategoryItem } from '@/lib/data/navCategories';

interface NavbarProps {
  wishlistCount?: number;
  cartCount?: number;
  headerCategories?: NavCategoryItem[];
  onOpenSearch?: () => void;
  onOpenWishlist?: () => void;
  onOpenCart?: () => void;
}

interface SearchApiResponse {
  success: boolean;
  data: ProductCardData[];
}

export function Navbar({
  wishlistCount = 0,
  cartCount = 0,
  headerCategories = [],
  onOpenSearch,
  onOpenWishlist,
  onOpenCart,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { country: currentCountry, setCountry: setCurrentCountry, activeCurrency, formatPrice } =
    useCurrency();
  const storeSettings = useStoreSettings();

  useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (mounted) {
        setIsAuthenticated(Boolean(data.user));
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setIsAuthenticated(Boolean(session?.user));
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Inline Desktop Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ProductCardData[]>([]);
  const [searchState, setSearchState] = useState<'idle' | 'loading' | 'results' | 'empty' | 'error'>('idle');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(-1);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeCountry = SUPPORTED_COUNTRIES[currentCountry] || SUPPORTED_COUNTRIES.US;

  const navLinks = [
    { label: 'Home', href: '/' },
    ...headerCategories.map((cat) => ({
      label: cat.name,
      href: `/shop/${cat.slug}`,
    })),
    { label: 'About Us', href: '/about' },
    { label: 'Contact', href: '/contact' },
  ];

  // Close inline search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortRef.current) abortRef.current.abort();

    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearchState('idle');
      setFocusedIdx(-1);
      return;
    }

    setSearchState('loading');

    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch(
          `/api/v1/products?search=${encodeURIComponent(trimmed)}&pageSize=8`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setSearchState('error');
          return;
        }
        const json: SearchApiResponse = await res.json();
        if (!json.success) {
          setSearchState('error');
          return;
        }
        setSearchResults(json.data);
        setSearchState(json.data.length === 0 ? 'empty' : 'results');
        setFocusedIdx(-1);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setSearchState('error');
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery]);

  const handleSearchKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        setIsDropdownOpen(false);
        searchInputRef.current?.blur();
        return;
      }
      if (searchState !== 'results' || searchResults.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIdx((prev) => Math.min(prev + 1, searchResults.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIdx((prev) => Math.max(prev - 1, -1));
      } else if (e.key === 'Enter' && focusedIdx >= 0) {
        e.preventDefault();
        const item = searchResults[focusedIdx];
        if (item) {
          setIsDropdownOpen(false);
          router.push(`/product/${item.slug}`);
        }
      }
    },
    [searchState, searchResults, focusedIdx, router]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsDropdownOpen(true);
    if (searchState === 'results' && searchResults.length > 0) {
      const target = focusedIdx >= 0 ? searchResults[focusedIdx] : searchResults[0];
      if (target) {
        setIsDropdownOpen(false);
        router.push(`/product/${target.slug}`);
      }
    }
  };

  return (
    <>
      {/* Main Dark Slate Header (#3e454c) */}
      <header className="sticky top-0 z-40 bg-[#3e454c] text-white shadow-sm">
        <div className="container mx-auto px-4 md:px-8">
          {/* Top Utility Links Row */}
          <div className="hidden lg:flex items-center justify-end gap-5 pt-2 pb-1 text-[12px] text-white/85">
            {navLinks.map((link) => {
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`hover:text-[#e5bc41] transition-colors ${
                    isActive ? 'text-[#e5bc41] font-medium' : ''
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <span className="text-white/25">|</span>
            {isAuthenticated ? (
              <Link
                href="/account"
                className={`hover:text-[#e5bc41] transition-colors ${
                  pathname.startsWith('/account') ? 'text-[#e5bc41] font-medium' : ''
                }`}
              >
                Account
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className={`hover:text-[#e5bc41] transition-colors ${
                    pathname === '/auth/login' ? 'text-[#e5bc41] font-medium' : ''
                  }`}
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/register"
                  className={`hover:text-[#e5bc41] transition-colors ${
                    pathname === '/auth/register' ? 'text-[#e5bc41] font-medium' : ''
                  }`}
                >
                  Create Account
                </Link>
              </>
            )}
            <span className="text-white/25">|</span>
            <button
              onClick={() => setIsCurrencyModalOpen(true)}
              className="hover:text-[#e5bc41] transition-colors cursor-pointer"
            >
              {activeCountry.name} ({activeCurrency.currencyCode})
            </button>
          </div>

          {/* Main Row: Logo + Inline Search Bar + Cart Button */}
          <div className="py-3 flex items-center justify-between gap-1.5 min-[375px]:gap-2 sm:gap-4">
            {/* Left: Mobile Menu + Brand Logo */}
            <div className="flex items-center gap-1 min-[375px]:gap-2 sm:gap-3 min-w-0 shrink-0">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="lg:hidden p-1.5 min-[375px]:p-2 -ml-1 text-white hover:text-[#e5bc41] transition-colors focus:outline-none"
                aria-label="Open mobile navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <Link
                href="/"
                className="inline-flex items-center gap-2 text-[15px] min-[375px]:text-lg sm:text-xl md:text-2xl font-serif tracking-[0.06em] min-[375px]:tracking-[0.1em] sm:tracking-[0.15em] uppercase text-white hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                {storeSettings.storeLogoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={storeSettings.storeLogoUrl}
                    alt={storeSettings.storeName}
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-sm object-contain shrink-0"
                  />
                )}
                <span>{storeSettings.storeName || BRAND_CONFIG.name}</span>
              </Link>
            </div>

            {/* Center: Direct Inline Search Bar (No Modal Popup) */}
            <div ref={searchContainerRef} className="hidden md:block flex-1 min-w-0 max-w-2xl mx-2 lg:mx-4 relative">
              <form onSubmit={handleSearchSubmit} className="w-full flex items-center relative">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setIsDropdownOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search for handbags, stilettos, sandals & more..."
                  aria-label="Search products"
                  className="flex-1 min-w-0 w-full bg-white text-[#3e454c] placeholder-[#6e757c]/75 text-sm px-3 lg:px-4 py-2.5 pr-9 rounded-l-[2px] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-14 top-1/2 -translate-y-1/2 p-1 text-[#6e757c] hover:text-[#3e454c]"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-[#e5bc41] hover:bg-[#d8af34] text-[#3e454c] px-5 py-2.5 rounded-r-[2px] flex items-center justify-center transition-colors shrink-0"
                  aria-label="Submit search"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {/* Inline Search Dropdown */}
              {isDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white text-[#3e454c] border border-[#e2e5e8] rounded-lg shadow-xl z-50 max-h-[70vh] overflow-y-auto p-3">
                  {searchState === 'idle' && (
                    <div className="py-3 px-2 text-center text-xs text-[#6e757c]">
                      Type at least 2 characters to search the Maison Élan catalog.
                    </div>
                  )}

                  {searchState === 'loading' && (
                    <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#6e757c]">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Searching collection&hellip;</span>
                    </div>
                  )}

                  {searchState === 'empty' && (
                    <div className="py-6 text-center text-xs text-[#6e757c]">
                      No pieces matched &quot;{searchQuery.trim()}&quot;.
                    </div>
                  )}

                  {searchState === 'error' && (
                    <div className="py-5 text-center text-xs text-[#6e757c]">
                      Search is currently unavailable. Browse{' '}
                      <Link
                        href="/shop/woman-handbags"
                        onClick={() => setIsDropdownOpen(false)}
                        className="underline text-[#3e454c] font-medium"
                      >
                        Handbags
                      </Link>{' '}
                      or{' '}
                      <Link
                        href="/shop/woman-sandals"
                        onClick={() => setIsDropdownOpen(false)}
                        className="underline text-[#3e454c] font-medium"
                      >
                        Sandals
                      </Link>
                      .
                    </div>
                  )}

                  {searchState === 'results' && (
                    <div className="space-y-1">
                      {searchResults.map((product, idx) => (
                        <Link
                          key={product.id}
                          href={`/product/${product.slug}`}
                          onClick={() => setIsDropdownOpen(false)}
                          className={`flex items-center gap-3 p-2 rounded-md transition-colors ${
                            focusedIdx === idx
                              ? 'bg-[#f7f7f7]'
                              : 'hover:bg-[#f7f7f7]'
                          }`}
                        >
                          <div className="relative w-11 h-12 rounded overflow-hidden bg-[#f7f7f7] shrink-0">
                            {product.primaryImage && (
                              <Image
                                src={product.primaryImage}
                                alt={product.title}
                                fill
                                sizes="44px"
                                className="object-cover"
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-[#6e757c] block">
                              {product.categoryName}
                            </span>
                            <p className="text-sm font-serif text-[#3e454c] truncate">
                              {product.title}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-[#3e454c] shrink-0">
                            {formatPrice(product.basePriceUsd)}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#6e757c] shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Mobile Search + Wishlist + Gold Cart Button */}
            <div className="flex items-center gap-0.5 min-[375px]:gap-1 sm:gap-2 shrink-0">
              <button
                onClick={onOpenSearch}
                className="md:hidden p-1.5 min-[375px]:p-2 text-white hover:text-[#e5bc41] transition-colors"
                aria-label="Search"
              >
                <Search className="w-5 h-5" />
              </button>

              <Link
                href={isAuthenticated ? '/account' : '/auth/login'}
                className="hidden sm:inline-flex p-2 text-white/90 hover:text-[#e5bc41] transition-colors"
                aria-label={isAuthenticated ? 'Account' : 'Sign In'}
              >
                <User className="w-4 h-4" />
              </Link>

              <button
                onClick={onOpenWishlist}
                className="p-1.5 min-[375px]:p-2 text-white/90 hover:text-[#e5bc41] transition-colors relative"
                aria-label="Wishlist"
              >
                <Heart className="w-4 h-4" />
                {wishlistCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#e5bc41] text-[#3e454c] text-[10px] font-bold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </button>

              <button
                onClick={onOpenCart}
                className="bg-[#e5bc41] hover:bg-[#d8af34] text-[#3e454c] font-medium text-xs px-2 min-[375px]:px-2.5 sm:px-4 py-2 sm:py-2.5 rounded-[2px] shadow-sm inline-flex items-center gap-1 min-[375px]:gap-1.5 sm:gap-2 transition-colors"
                aria-label="Shopping Cart"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">Cart</span>
                <span className="bg-black/15 px-1.5 py-0.5 rounded-[2px] text-[11px] font-semibold">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Currency Selector Modal */}
      <CurrencySelectorModal
        isOpen={isCurrencyModalOpen}
        onClose={() => setIsCurrencyModalOpen(false)}
        selectedCountry={currentCountry}
        onSelectCountry={(country) => setCurrentCountry(country)}
      />

      {/* Mobile Navigation Drawer */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onOpenCurrencySelector={() => setIsCurrencyModalOpen(true)}
        activeCountryName={activeCountry.name}
        activeCurrencyCode={activeCurrency.currencyCode}
        isAuthenticated={isAuthenticated}
        headerCategories={headerCategories}
      />
    </>
  );
}
