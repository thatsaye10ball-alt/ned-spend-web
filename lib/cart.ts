// NED SPEND — shared cart helpers (client-safe).
//
// The cart is a { slug: quantity } map in localStorage
// ("ned-spend-cart"), shared by the homepage, product detail pages and
// checkout. It is a shopping list only until Stripe lands: nothing here
// creates an order or charges anything.
//
// Hardening: a corrupt or tampered cart (bad JSON, an array, string or
// negative quantities) used to leak through as-is and could break the
// cart math on the homepage and checkout. readCart now keeps only
// finite, non-negative integer quantities and drops everything else.
// Quantities are capped at MAX_CART_QTY (99) per line so a repeated
// add can never run away.

export const CART_KEY = "ned-spend-cart";

/** Maximum quantity of one product in the cart. */
export const MAX_CART_QTY = 99;

export function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return 0;
  return Math.max(0, Math.min(MAX_CART_QTY, Math.floor(qty)));
}

export function readCart(): Record<string, number> {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const clean: Record<string, number> = {};
    for (const [slug, qty] of Object.entries(parsed)) {
      if (typeof slug !== "string" || slug.length === 0) continue;
      if (typeof qty !== "number" || !Number.isFinite(qty)) continue;
      const n = clampQty(qty);
      if (n > 0) clean[slug] = n;
    }
    return clean;
  } catch {
    // Corrupt cart data: start fresh rather than crash the page.
  }
  return {};
}

export function writeCart(cart: Record<string, number>): void {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // Storage full/blocked: the caller still shows the change locally.
  }
}
