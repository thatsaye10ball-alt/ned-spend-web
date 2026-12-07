// NED SPEND — shared cart helpers (client-safe).
//
// The cart is a { slug: quantity } map in localStorage
// ("ned-spend-cart"), shared by the homepage, product detail pages and
// checkout. It is a shopping list only until Stripe lands: nothing here
// creates an order or charges anything.

export const CART_KEY = "ned-spend-cart";

export function readCart(): Record<string, number> {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object")
      return parsed as Record<string, number>;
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
