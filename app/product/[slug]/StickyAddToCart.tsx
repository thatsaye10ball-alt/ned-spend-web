"use client";
// Mobile sticky bar: appears ONLY after the main buy box scrolls out
// of view, so there is never a duplicate Add to cart on screen.
// Sits above the mobile tab bar + safe-area inset; no overlap.
import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { readCart, writeCart, MAX_CART_QTY } from "../../../lib/cart";
import { Button } from "../../../components/ui/button";

export default function StickyAddToCart({ slug, name, price, compareAtPrice }: {
  slug: string; name: string; price: number; compareAtPrice: number;
}) {
  const [notice, setNotice] = useState("");
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const target = document.getElementById("buy-box");
    if (!target) { setVisible(true); return; }
    const obs = new IntersectionObserver(([e]) => setVisible(!e.isIntersecting), { threshold: 0 });
    obs.observe(target);
    return () => obs.disconnect();
  }, []);
  const add = () => {
    const cart = readCart();
    cart[slug] = Math.min(MAX_CART_QTY, (cart[slug] ?? 0) + 1);
    writeCart(cart);
    setNotice("Added to cart");
    setTimeout(() => setNotice(""), 2600);
  };
  if (!visible) return null;
  return (
    <div className="fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] z-20 border-t border-brand-line bg-white/95 px-4 py-2.5 shadow-[0_-4px_16px_rgba(23,63,112,0.10)] backdrop-blur md:hidden" aria-label={`Add ${name} to cart`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <strong className="text-[19px] font-extrabold tabular-nums text-[#172b4a]">${price.toFixed(2)}</strong>
            {compareAtPrice > price && <del className="text-[11px] tabular-nums text-[#9ba5b2]">${compareAtPrice.toFixed(2)}</del>}
          </div>
          <p className="m-0 truncate text-[10px] text-muted" aria-live="polite">{notice || name}</p>
        </div>
        <Button className="ml-auto h-12 flex-1" onClick={add}><ShoppingCart size={18} /> Add to cart</Button>
      </div>
    </div>
  );
}
