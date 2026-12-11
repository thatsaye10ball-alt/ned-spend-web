// NED SPEND — shared wishlist (client-safe, localStorage).
// One list shared by homepage cards, category cards, product pages and
// /wishlist, so "saved" always means the same thing everywhere. Stored
// locally until customer accounts sync wishlists server-side.
export const WISHLIST_KEY = "ned-spend-wishlist";

export function parseWishlist(raw: string | null): string[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((x): x is string => typeof x === "string" && x.length > 0))];
  } catch { return []; }
}
export function readWishlist(): string[] {
  try { return parseWishlist(localStorage.getItem(WISHLIST_KEY)); } catch { return []; }
}
export function writeWishlist(list: string[]): void {
  try { localStorage.setItem(WISHLIST_KEY, JSON.stringify([...new Set(list)])); } catch { /* session-only */ }
  try { window.dispatchEvent(new Event("ned-spend-wishlist")); } catch { /* non-browser */ }
}
/** Toggle one slug; returns the new list. */
export function toggleWishlist(slug: string): string[] {
  const list = readWishlist();
  const next = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug];
  writeWishlist(next);
  return next;
}
