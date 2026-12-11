// NED SPEND — sticky add-to-cart bar (product pages, phones only).
//
// Temu/Amazon-app pattern: price + Add to cart stay thumb-reachable
// while the shopper scrolls the gallery, contents and delivery info.
// Sits directly above the mobile tab bar (which is ~62px tall), so
// both stay visible and neither covers the other. Desktop keeps the
// in-page add-to-cart button only.
//
// Same shared cart as everywhere else: localStorage "ned-spend-cart".
// No checkout is connected — the cart is a shopping list only until
// Stripe/payments land.

"use client";

import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { readCart, writeCart, MAX_CART_QTY } from "../../../lib/cart";
import { Button } from "../../../components/ui/button";

export default function StickyAddToCart({
  slug,
  name,
  price,
  compareAtPrice,
}: {
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number;
}) {
  const [notice, setNotice] = useState("");

  const add = () => {
    const cart = readCart();
    cart[slug] = Math.min(MAX_CART_QTY, (cart[slug] ?? 0) + 1);
    writeCart(cart);
    setNotice("Added to cart");
    setTimeout(() => setNotice(""), 2600);
  };

  return (
    <div
      className="fixed inset-x-0 bottom-[62px] z-20 border-t border-brand-line bg-white/95 px-4 py-2.5 shadow-[0_-4px_16px_rgba(23,63,112,0.10)] backdrop-blur md:hidden"
      aria-label={`Add ${name} to cart`}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <strong className="text-[19px] font-extrabold tabular-nums text-[#172b4a]">
              ${price.toFixed(2)}
            </strong>
            {compareAtPrice > price && (
              <del className="text-[11px] tabular-nums text-[#9ba5b2]">
                ${compareAtPrice.toFixed(2)}
              </del>
            )}
          </div>
          <p className="m-0 truncate text-[10px] text-muted" aria-live="polite">
            {notice || name}
          </p>
        </div>
        <Button className="ml-auto h-12 flex-1" onClick={add}>
          <ShoppingCart size={18} /> Add to cart
        </Button>
      </div>
    </div>
  );
}
