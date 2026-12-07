// NED SPEND — product display math (pure functions, no DOM).
//
// Shared by the product card (components/product-card.tsx) so the
// discount pill and "Save $X.XX" line are computed identically on the
// homepage, category pages and product detail pages. Prices are the
// customer-facing retail price and compare-at price only — supplier
// costs never appear here.

/** Whole-percent discount, 0 when the compare-at price is not above the price. */
export function discountPercent(price: number, compareAtPrice: number): number {
  if (compareAtPrice <= price) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

/** Dollars saved vs the compare-at price, 0 when there is no discount. */
export function saveAmount(price: number, compareAtPrice: number): number {
  if (compareAtPrice <= price) return 0;
  return compareAtPrice - price;
}
