'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useCurrency } from './CurrencyContext';
import { formatCurrencyAmount } from '@/lib/currency/formatCurrency';
import type { ValidatedCartItem } from '@/lib/data/cart';

interface StoredCartRef {
  variantId: string;
  quantity: number;
}

interface CartContextValue {
  items: ValidatedCartItem[];
  totalQuantity: number;
  subtotal: number;
  formattedSubtotal: string;
  isCartOpen: boolean;
  isLoading: boolean;
  cartError: string | null;
  openCart: () => void;
  closeCart: () => void;
  addItem: (variantId: string, quantity?: number) => Promise<boolean>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  totalQuantity: 0,
  subtotal: 0,
  formattedSubtotal: '$0.00',
  isCartOpen: false,
  isLoading: false,
  cartError: null,
  openCart: () => {},
  closeCart: () => {},
  addItem: async () => false,
  updateQuantity: async () => {},
  removeItem: async () => {},
  clearCart: async () => {},
  refreshCart: async () => {},
});

const STORAGE_KEY = 'maison_cart_items';

function readStoredItems(): StoredCartRef[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is StoredCartRef =>
        typeof x?.variantId === 'string' && typeof x?.quantity === 'number' && x.quantity > 0
    );
  } catch {
    return [];
  }
}

function writeStoredItems(refs: StoredCartRef[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(refs));
  } catch {
    // Ignore storage errors
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { activeCurrency } = useCurrency();
  const [items, setItems] = useState<ValidatedCartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [formattedSubtotal, setFormattedSubtotal] = useState('$0.00');
  const [totalQuantity, setTotalQuantity] = useState(0);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const inFlightAddRef = useRef(false);
  const lastAutoSyncedCurrencyRef = useRef<string | null>(null);

  const recomputeTotals = useCallback(
    (nextItems: ValidatedCartItem[]) => {
      const decimals = activeCurrency.decimalPlaces ?? 2;
      const factor = Math.pow(10, decimals);
      const nextSub =
        Math.round(
          (nextItems.reduce((acc, it) => acc + it.lineTotal, 0) + Number.EPSILON) * factor
        ) / factor;
      const nextQty = nextItems.reduce((acc, it) => acc + it.quantity, 0);
      setItems(nextItems);
      setSubtotal(nextSub);
      setFormattedSubtotal(formatCurrencyAmount(nextSub, activeCurrency));
      setTotalQuantity(nextQty);
    },
    [activeCurrency]
  );

  const syncWithServer = useCallback(
    async (refs: StoredCartRef[]) => {
      setIsLoading(true);
      setCartError(null);
      try {
        // First try authenticated/session cart GET
        const getRes = await fetch(
          `/api/v1/cart?currency=${encodeURIComponent(activeCurrency.currencyCode)}`
        );
        const getJson = getRes.ok ? await getRes.json() : null;

        if (getJson?.success && getJson.data?.ownership === 'authenticated') {
          setItems(getJson.data.items);
          setSubtotal(getJson.data.subtotal);
          setFormattedSubtotal(getJson.data.formattedSubtotal);
          setTotalQuantity(getJson.data.totalQuantity);
          return;
        }

        // Guest flow: validate stored variant refs server-side
        if (refs.length === 0) {
          setItems([]);
          setSubtotal(0);
          setFormattedSubtotal(
            activeCurrency.currencyCode === 'AED'
              ? 'AED 0.00'
              : `${activeCurrency.symbol}0.00`
          );
          setTotalQuantity(0);
          return;
        }

        const syncRes = await fetch('/api/v1/cart/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            currency: activeCurrency.currencyCode,
            items: refs,
          }),
        });
        const syncJson = syncRes.ok ? await syncRes.json() : null;
        if (syncJson?.success && syncJson.data) {
          setItems(syncJson.data.items);
          setSubtotal(syncJson.data.subtotal);
          setFormattedSubtotal(syncJson.data.formattedSubtotal);
          setTotalQuantity(syncJson.data.totalQuantity);
          // Prune unavailable items from local refs
          writeStoredItems(
            (syncJson.data.items as ValidatedCartItem[]).map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            }))
          );
        }
      } catch {
        setCartError('Unable to sync shopping bag.');
      } finally {
        setIsLoading(false);
      }
    },
    [activeCurrency]
  );

  const refreshCart = useCallback(async () => {
    const refs = readStoredItems();
    await syncWithServer(refs);
  }, [syncWithServer]);

  useEffect(() => {
    if (lastAutoSyncedCurrencyRef.current === activeCurrency.currencyCode) {
      return;
    }
    lastAutoSyncedCurrencyRef.current = activeCurrency.currencyCode;
    refreshCart();
  }, [activeCurrency.currencyCode, refreshCart]);

  const addItem = useCallback(
    async (variantId: string, quantity = 1): Promise<boolean> => {
      if (inFlightAddRef.current) return false;
      inFlightAddRef.current = true;
      setIsLoading(true);
      setCartError(null);
      try {
        const res = await fetch(
          `/api/v1/cart?currency=${encodeURIComponent(activeCurrency.currencyCode)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ variantId, quantity }),
          }
        );
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          setCartError(json?.error?.message || 'Unable to add item to cart.');
          return false;
        }

        const serverItem = json.data?.item as ValidatedCartItem | undefined;
        if (serverItem) {
          const decimals = activeCurrency.decimalPlaces ?? 2;
          const factor = Math.pow(10, decimals);

          // Update local guest storage refs when unauthenticated
          if (json.data?.ownership !== 'authenticated') {
            const refs = readStoredItems();
            const existingRef = refs.find((r) => r.variantId === variantId);
            const nextQty = Math.min(
              serverItem.availableStock,
              (existingRef?.quantity ?? 0) + quantity
            );
            const nextRefs = existingRef
              ? refs.map((r) =>
                  r.variantId === variantId ? { ...r, quantity: nextQty } : r
                )
              : [...refs, { variantId, quantity: nextQty }];
            writeStoredItems(nextRefs);
          }

          // Update cart state in 1 round-trip using server-verified item & unit price
          const existingItem = items.find((i) => i.variantId === variantId);
          const mergedQty = Math.min(
            serverItem.availableStock,
            (existingItem?.quantity ?? 0) + quantity
          );
          const lineTotal =
            Math.round((serverItem.unitPrice * mergedQty + Number.EPSILON) * factor) / factor;
          const updatedItem: ValidatedCartItem = {
            ...serverItem,
            quantity: mergedQty,
            lineTotal,
            formattedLineTotal: formatCurrencyAmount(lineTotal, activeCurrency),
          };
          const nextItems = existingItem
            ? items.map((i) => (i.variantId === variantId ? updatedItem : i))
            : [...items, updatedItem];
          recomputeTotals(nextItems);
        } else {
          await refreshCart();
        }
        return true;
      } catch {
        setCartError('Network error while adding item.');
        return false;
      } finally {
        inFlightAddRef.current = false;
        setIsLoading(false);
      }
    },
    [activeCurrency, items, recomputeTotals, refreshCart]
  );

  const updateQuantity = useCallback(
    async (variantId: string, quantity: number) => {
      setIsLoading(true);
      setCartError(null);
      try {
        const res = await fetch(
          `/api/v1/cart?currency=${encodeURIComponent(activeCurrency.currencyCode)}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ variantId, quantity }),
          }
        );
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          setCartError(json?.error?.message || 'Unable to update quantity.');
          return;
        }

        const serverItem = json.data?.item as ValidatedCartItem | undefined;
        const resolvedQty = serverItem?.quantity ?? quantity;

        const refs = readStoredItems();
        const nextRefs =
          resolvedQty <= 0
            ? refs.filter((r) => r.variantId !== variantId)
            : refs.map((r) =>
                r.variantId === variantId ? { ...r, quantity: resolvedQty } : r
              );
        writeStoredItems(nextRefs);

        if (resolvedQty <= 0) {
          recomputeTotals(items.filter((i) => i.variantId !== variantId));
        } else if (serverItem) {
          recomputeTotals(
            items.map((i) => (i.variantId === variantId ? serverItem : i))
          );
        } else {
          await syncWithServer(nextRefs);
        }
      } catch {
        setCartError('Network error while updating bag.');
      } finally {
        setIsLoading(false);
      }
    },
    [activeCurrency.currencyCode, items, recomputeTotals, syncWithServer]
  );

  const removeItem = useCallback(
    async (variantId: string) => {
      await updateQuantity(variantId, 0);
    },
    [updateQuantity]
  );

  const clearCart = useCallback(async () => {
    setIsLoading(true);
    try {
      await fetch('/api/v1/cart', { method: 'DELETE' });
      writeStoredItems([]);
      await syncWithServer([]);
    } finally {
      setIsLoading(false);
    }
  }, [syncWithServer]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const value = useMemo(
    () => ({
      items,
      totalQuantity,
      subtotal,
      formattedSubtotal,
      isCartOpen,
      isLoading,
      cartError,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCart,
    }),
    [
      items,
      totalQuantity,
      subtotal,
      formattedSubtotal,
      isCartOpen,
      isLoading,
      cartError,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
