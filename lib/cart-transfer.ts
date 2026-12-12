// NED SPEND — Ploy cart carry-over into backend checkout (2026-12-11).
//
// Ploy is the main storefront; checkout runs on this backend. The two
// are different origins, so localStorage carts cannot be shared. Ploy
// sends its cart in the checkout link instead:
//
//   /checkout?source=ploy&cart=trunk-command-kit:2,fur-free-home-kit:1
//
// Slugs + quantities ONLY. No prices, names, or personal data travel in
// the URL: the backend re-prices every line from its own catalog and
// the checkout session endpoint re-validates stock server-side, so a
// tampered link can at worst put catalog items in the customer's own
// cart. Unknown slugs are kept so checkout can warn about them
// honestly instead of silently dropping items.
//
// Semantics: a valid transfer REPLACES the backend cart (the customer
// just reviewed this exact cart on Ploy; adding would double-count
// items already in a stale backend cart). Checkout strips the params
// from the URL after applying, so a refresh never re-applies it.

import { clampQty } from "./cart";

export const MAX_TRANSFER_LINES = 50;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;

export interface CartTransferLine {
  slug: string;
  quantity: number;
}

/** Serialize cart lines for the checkout link. Invalid lines dropped. */
export function serializeCartTransfer(
  lines: { slug: string; quantity: number }[],
): string {
  const merged = new Map<string, number>();
  for (const line of lines) {
    if (!SLUG_RE.test(line.slug)) continue;
    const qty = clampQty(line.quantity);
    if (qty <= 0) continue;
    merged.set(line.slug, clampQty((merged.get(line.slug) ?? 0) + qty));
    if (merged.size >= MAX_TRANSFER_LINES) break;
  }
  return [...merged.entries()].map(([slug, qty]) => `${slug}:${qty}`).join(",");
}

/** Parse a `cart` query param. Anything malformed is dropped, never
 *  guessed: bad slug, missing/non-numeric/zero quantity, extra fields. */
export function parseCartTransfer(
  param: string | null | undefined,
): CartTransferLine[] {
  if (!param) return [];
  const merged = new Map<string, number>();
  for (const part of param.split(",")) {
    const pieces = part.trim().split(":");
    if (pieces.length !== 2) continue;
    const [slug, qtyRaw] = pieces;
    if (!SLUG_RE.test(slug)) continue;
    if (!/^\d{1,3}$/.test(qtyRaw)) continue;
    const qty = clampQty(Number(qtyRaw));
    if (qty <= 0) continue;
    if (!merged.has(slug) && merged.size >= MAX_TRANSFER_LINES) continue;
    merged.set(slug, clampQty((merged.get(slug) ?? 0) + qty));
  }
  return [...merged.entries()].map(([slug, quantity]) => ({ slug, quantity }));
}

/** Apply a transfer to the stored backend cart. A non-empty transfer
 *  replaces the stored cart; an empty/invalid one changes nothing. */
export function applyCartTransfer(
  existing: Record<string, number>,
  lines: CartTransferLine[],
): { cart: Record<string, number>; applied: boolean; itemCount: number } {
  if (lines.length === 0) {
    return { cart: existing, applied: false, itemCount: 0 };
  }
  const cart: Record<string, number> = {};
  let itemCount = 0;
  for (const line of lines) {
    cart[line.slug] = line.quantity;
    itemCount += line.quantity;
  }
  return { cart, applied: true, itemCount };
}
