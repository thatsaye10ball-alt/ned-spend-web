// NED SPEND — cart drawer math (client-safe, pure).
//
// DoorDash-style cart layout, NED SPEND honesty rules: subtotal is
// the catalog prices times quantity, savings count ONLY a genuine
// compare-at price above the selling price, and delivery/taxes/fees
// are never invented here — the drawer says they are calculated at
// checkout. A delivery-day range is shown only when every known
// line carries supplier delivery estimates.

export type CartLineProduct = {
  id: string;
  price: number;
  oldPrice: number;
  deliveryDaysMin?: number;
  deliveryDaysMax?: number;
};

export type CartSummary = {
  /** Total units, including slugs no longer in the catalog. */
  count: number;
  subtotalCents: number;
  /** Genuine compare-at savings only; 0 when none. */
  savingsCents: number;
  /** Cart slugs with no matching catalog product. */
  unknownSlugs: string[];
  /**
   * "3–7 days" style supplier estimate, or null when any known line
   * lacks delivery estimates (drawer then says calculated at
   * checkout instead of guessing).
   */
  deliveryEstimate: string | null;
};

export function buildCartSummary(
  cart: Record<string, number>,
  products: CartLineProduct[],
): CartSummary {
  const byId = new Map(products.map((p) => [p.id, p]));
  let count = 0;
  let subtotalCents = 0;
  let savingsCents = 0;
  const unknownSlugs: string[] = [];
  let minDays: number | null = null;
  let maxDays: number | null = null;
  let deliveryKnown = true;
  let knownLines = 0;

  for (const [slug, qty] of Object.entries(cart)) {
    if (!Number.isFinite(qty) || qty <= 0) continue;
    count += qty;
    const p = byId.get(slug);
    if (!p) {
      unknownSlugs.push(slug);
      continue;
    }
    knownLines += 1;
    subtotalCents += Math.round(p.price * 100) * qty;
    if (p.oldPrice > p.price) {
      savingsCents += Math.round((p.oldPrice - p.price) * 100) * qty;
    }
    if (
      p.deliveryDaysMin === undefined ||
      p.deliveryDaysMax === undefined ||
      p.deliveryDaysMin <= 0 ||
      p.deliveryDaysMax < p.deliveryDaysMin
    ) {
      deliveryKnown = false;
    } else {
      minDays = minDays === null ? p.deliveryDaysMin : Math.min(minDays, p.deliveryDaysMin);
      maxDays = maxDays === null ? p.deliveryDaysMax : Math.max(maxDays, p.deliveryDaysMax);
    }
  }

  return {
    count,
    subtotalCents,
    savingsCents,
    unknownSlugs,
    deliveryEstimate:
      deliveryKnown && knownLines > 0 && minDays !== null && maxDays !== null
        ? minDays === maxDays
          ? `${minDays} day${minDays === 1 ? "" : "s"}`
          : `${minDays}–${maxDays} days`
        : null,
  };
}

export function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
