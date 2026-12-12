// Public backend only: the preview deployment is Vercel-SSO protected,
// so customers following checkout/orders links there hit a login wall.
// Set PUBLIC_BACKEND_URL to the preview URL for owner-only testing.
const DEFAULT_BACKEND = "https://ned-spend-web.vercel.app";

export const BACKEND_URL = (import.meta.env.PUBLIC_BACKEND_URL || DEFAULT_BACKEND).replace(/\/$/, "");
export const backendLinks = {
  checkout: `${BACKEND_URL}/checkout`,
  orders: `${BACKEND_URL}/account/orders`,
  tracking: (orderId: string) => `${BACKEND_URL}/orders/${encodeURIComponent(orderId)}`,
  returns: `${BACKEND_URL}/account/orders`,
  catalogApi: `${BACKEND_URL}/api/catalog`,
  ordersApi: `${BACKEND_URL}/api/orders`,
  healthApi: `${BACKEND_URL}/api/health`,
};

/**
 * Checkout link carrying the Ploy cart to the backend checkout.
 * Slugs + quantities only — no prices or personal data in the URL;
 * the backend re-prices from its own catalog and re-validates stock.
 * Format must stay in sync with backend lib/cart-transfer.ts:
 *   /checkout?source=ploy&cart=slug:qty,slug:qty
 */
export function checkoutWithCart(
  lines: { slug: string; quantity: number }[],
): string {
  const merged = new Map<string, number>();
  for (const line of lines) {
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(line.slug)) continue;
    const qty = Math.max(0, Math.min(99, Math.floor(line.quantity)));
    if (!Number.isFinite(qty) || qty <= 0) continue;
    merged.set(line.slug, Math.min(99, (merged.get(line.slug) ?? 0) + qty));
    if (merged.size >= 50) break;
  }
  if (merged.size === 0) return backendLinks.checkout;
  const cart = [...merged.entries()].map(([slug, qty]) => `${slug}:${qty}`).join(",");
  return `${backendLinks.checkout}?source=ploy&cart=${encodeURIComponent(cart)}`;
}
