/**
 * Client-side shopping state for the prototype: cart, saved items (wishlist)
 * and recently viewed products. Persisted to localStorage so it survives page
 * loads, since every route is its own React island.
 *
 * No payment or order data lives here. When checkout is built it should move
 * to Supabase (cart per user) and Stripe Checkout sessions; keep this API
 * (`add`, `remove`, `setQuantity`, `toggleSaved`, `markViewed`) so UI code
 * does not change.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useEffect, useState } from "react";

export interface CartLine {
  slug: string;
  quantity: number;
}

interface ShopState {
  cart: CartLine[];
  saved: string[];
  recentlyViewed: string[];
  add: (slug: string, quantity?: number) => void;
  remove: (slug: string) => void;
  setQuantity: (slug: string, quantity: number) => void;
  clearCart: () => void;
  toggleSaved: (slug: string) => void;
  markViewed: (slug: string) => void;
}

export const useShopStore = create<ShopState>()(
  persist(
    (set) => ({
      cart: [],
      saved: [],
      recentlyViewed: [],
      add: (slug, quantity = 1) =>
        set((state) => {
          const existing = state.cart.find((line) => line.slug === slug);
          if (existing) {
            return {
              cart: state.cart.map((line) =>
                line.slug === slug
                  ? { ...line, quantity: Math.min(line.quantity + quantity, 10) }
                  : line,
              ),
            };
          }
          return { cart: [...state.cart, { slug, quantity }] };
        }),
      remove: (slug) => set((state) => ({ cart: state.cart.filter((line) => line.slug !== slug) })),
      setQuantity: (slug, quantity) =>
        set((state) => ({
          cart:
            quantity <= 0
              ? state.cart.filter((line) => line.slug !== slug)
              : state.cart.map((line) =>
                  line.slug === slug ? { ...line, quantity: Math.min(quantity, 10) } : line,
                ),
        })),
      clearCart: () => set({ cart: [] }),
      toggleSaved: (slug) =>
        set((state) => ({
          saved: state.saved.includes(slug)
            ? state.saved.filter((item) => item !== slug)
            : [slug, ...state.saved],
        })),
      markViewed: (slug) =>
        set((state) => ({
          recentlyViewed: [slug, ...state.recentlyViewed.filter((item) => item !== slug)].slice(0, 12),
        })),
    }),
    {
      name: "ned-spend-shop",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);

/**
 * Rehydrates the persisted store once on the client and reports when it is
 * ready, so server HTML and the first client render match (empty cart), then
 * the real saved state appears.
 */
export function useShopHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const done = () => setHydrated(true);
    if (useShopStore.persist.hasHydrated()) {
      done();
      return;
    }
    const unsubscribe = useShopStore.persist.onFinishHydration(done);
    void useShopStore.persist.rehydrate();
    return unsubscribe;
  }, []);
  return hydrated;
}

/** Non-persisted UI feedback: the product most recently added to the cart. */
interface CartToastState {
  lastAdded: { slug: string; at: number } | null;
  show: (slug: string) => void;
  dismiss: () => void;
}

export const useCartToast = create<CartToastState>()((set) => ({
  lastAdded: null,
  show: (slug) => set({ lastAdded: { slug, at: Date.now() } }),
  dismiss: () => set({ lastAdded: null }),
}));

/** Adds to cart and shows the confirmation toast. Use this from buttons. */
export function addToCart(slug: string, quantity = 1): void {
  useShopStore.getState().add(slug, quantity);
  useCartToast.getState().show(slug);
}

export function useCartCount(): number {
  const hydrated = useShopHydrated();
  const count = useShopStore((state) => state.cart.reduce((sum, line) => sum + line.quantity, 0));
  return hydrated ? count : 0;
}
