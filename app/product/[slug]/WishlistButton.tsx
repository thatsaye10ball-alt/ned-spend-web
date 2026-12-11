// NED SPEND — wishlist toggle for product pages.
// Stored locally (ned-spend-wishlist, a slug array) until customer
// accounts sync wishlists server-side. No fake counts, just saved state.

"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";

const KEY = "ned-spend-wishlist";

function readWishlist(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export default function WishlistButton({ slug, name }: { slug: string; name: string }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(readWishlist().includes(slug));
  }, [slug]);

  const toggle = () => {
    const list = readWishlist();
    const next = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage unavailable — state still updates for this session
    }
    setSaved(next.includes(slug));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-md border px-4 text-sm font-bold transition-all active:scale-[0.98] ${
        saved
          ? "border-[#f3b8c6] bg-[#fff0f4] text-[#c2437e]"
          : "border-brand-line bg-white text-[#25344c] hover:border-[#8ab3f5] hover:text-brand-deep"
      }`}
    >
      <Heart size={18} fill={saved ? "#c2437e" : "none"} />
      {saved ? "Saved" : "Wishlist"}
    </button>
  );
}
