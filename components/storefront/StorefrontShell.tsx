'use client';

import React, { useState } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { SearchModal } from './SearchModal';
import { WishlistDrawer } from './WishlistDrawer';
import { CurrencyProvider } from './CurrencyContext';
import { CartProvider, useCart } from './CartContext';
import { CartDrawer } from './CartDrawer';
import { WishlistProvider, useWishlist } from './WishlistContext';
import { StoreSettingsProvider } from './StoreSettingsContext';
import type { NavCategoryItem } from '@/lib/data/navCategories';
import type { PublicStoreSettings } from '@/lib/data/storeSettings';

interface StorefrontShellProps {
  children: React.ReactNode;
  navCategories?: NavCategoryItem[];
  storeSettings?: PublicStoreSettings;
}

function StorefrontShellInner({ children, navCategories = [] }: StorefrontShellProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const { wishlistIds } = useWishlist();
  const { totalQuantity, openCart } = useCart();

  const headerCategories = navCategories.filter((c) => c.showInHeader);
  const footerCategories = navCategories.filter((c) => c.showInFooter);

  return (
    <div className="min-h-screen flex flex-col bg-brand-alabaster text-brand-charcoal selection:bg-brand-gold/20 selection:text-brand-onyx">
      <Navbar
        wishlistCount={wishlistIds.length}
        cartCount={totalQuantity}
        headerCategories={headerCategories}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenCart={openCart}
      />

      <main className="flex-1">{children}</main>

      <Footer footerCategories={footerCategories} />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
      />

      <CartDrawer />
    </div>
  );
}

export function StorefrontShell({
  children,
  navCategories = [],
  storeSettings,
}: StorefrontShellProps) {
  return (
    <StoreSettingsProvider settings={storeSettings}>
      <CurrencyProvider>
        <WishlistProvider>
          <CartProvider>
            <StorefrontShellInner navCategories={navCategories}>{children}</StorefrontShellInner>
          </CartProvider>
        </WishlistProvider>
      </CurrencyProvider>
    </StoreSettingsProvider>
  );
}
