'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import type { ProductCardData } from '@/types/product.types';

interface WishlistContextValue {
  items: ProductCardData[];
  wishlistIds: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  removeWishlistItem: (productId: string) => Promise<void>;
  clearWishlist: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue>({
  items: [],
  wishlistIds: [],
  isWishlisted: () => false,
  toggleWishlist: async () => {},
  removeWishlistItem: async () => {},
  clearWishlist: async () => {},
  refreshWishlist: async () => {},
});

const STORAGE_KEY = 'maison_wishlist';

function readLocalIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeLocalIds(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ProductCardData[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const refreshWishlist = useCallback(async () => {
    try {
      const localIds = readLocalIds();
      const query = localIds.length > 0 ? `?ids=${encodeURIComponent(localIds.join(','))}` : '';
      const res = await fetch(`/api/v1/wishlist${query}`);
      const json = res.ok ? await res.json() : null;

      if (json?.success && json.data) {
        const fetchedItems = (json.data.items || []) as ProductCardData[];
        const authMode = json.data.ownership === 'authenticated';
        setIsAuthenticated(authMode);
        setItems(fetchedItems);
        setWishlistIds(
          authMode ? fetchedItems.map((i) => i.id) : localIds
        );
      }
    } catch {
      // Ignore network errors
    }
  }, []);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const prevIds = wishlistIds;
      const prevItems = items;

      // Immediate optimistic UI update
      const nextIds = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];
      setWishlistIds(nextIds);
      if (exists) {
        setItems((prev) => prev.filter((item) => item.id !== productId));
      }

      if (isAuthenticated) {
        try {
          const res = exists
            ? await fetch(`/api/v1/wishlist?productId=${encodeURIComponent(productId)}`, {
                method: 'DELETE',
              })
            : await fetch('/api/v1/wishlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productId }),
              });

          if (!res.ok) {
            // Roll back optimistic state on server rejection
            setWishlistIds(prevIds);
            setItems(prevItems);
            return;
          }

          if (!exists) {
            await refreshWishlist();
          }
        } catch {
          setWishlistIds(prevIds);
          setItems(prevItems);
        }
        return;
      }

      writeLocalIds(nextIds);
      if (!exists) {
        await refreshWishlist();
      }
    },
    [wishlistIds, items, isAuthenticated, refreshWishlist]
  );

  const removeWishlistItem = useCallback(
    async (productId: string) => {
      const prevIds = wishlistIds;
      const prevItems = items;
      const nextIds = wishlistIds.filter((id) => id !== productId);
      setWishlistIds(nextIds);
      setItems((prev) => prev.filter((item) => item.id !== productId));

      if (isAuthenticated) {
        try {
          const res = await fetch(
            `/api/v1/wishlist?productId=${encodeURIComponent(productId)}`,
            { method: 'DELETE' }
          );
          if (!res.ok) {
            setWishlistIds(prevIds);
            setItems(prevItems);
          }
        } catch {
          setWishlistIds(prevIds);
          setItems(prevItems);
        }
        return;
      }

      writeLocalIds(nextIds);
    },
    [isAuthenticated, wishlistIds, items]
  );

  const clearWishlist = useCallback(async () => {
    if (isAuthenticated) {
      await fetch('/api/v1/wishlist', { method: 'DELETE' });
    }
    writeLocalIds([]);
    setWishlistIds([]);
    setItems([]);
  }, [isAuthenticated]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const value = useMemo(
    () => ({
      items,
      wishlistIds,
      isWishlisted,
      toggleWishlist,
      removeWishlistItem,
      clearWishlist,
      refreshWishlist,
    }),
    [
      items,
      wishlistIds,
      isWishlisted,
      toggleWishlist,
      removeWishlistItem,
      clearWishlist,
      refreshWishlist,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
