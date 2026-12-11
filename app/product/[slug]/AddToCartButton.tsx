// NED SPEND — add-to-cart button for product detail pages.
//
// Client component. The cart is shared with the homepage through
// localStorage ("ned-spend-cart", a { slug: quantity } map) — the homepage
// loads it on mount and saves it on change, so a product added here
// shows up in the homepage cart drawer. No checkout is connected:
// the cart is a shopping list only until Stripe/payments land.

"use client";

import { useState } from "react";
import { Plus, Minus, ShoppingCart } from "lucide-react";

import { readCart, writeCart, MAX_CART_QTY } from "../../../lib/cart";
import { Button } from "../../../components/ui/button";

export default function AddToCartButton({
  slug,
  name,
  price,
}: {
  slug: string;
  name: string;
  price: number;
}) {
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState("");

  const add = () => {
    const cart = readCart();
    cart[slug] = Math.min(MAX_CART_QTY, (cart[slug] ?? 0) + qty);
    writeCart(cart);
    setNotice(`Added ${qty} × ${name} to your cart.`);
    setTimeout(() => setNotice(""), 3000);
  };

  return (
    <div>
      <div className="quantity detail-qty">
        <span className="mr-1 text-xs font-bold text-[#456184]">Quantity</span>
        <button
          aria-label="Decrease quantity"
          className="transition hover:border-brand hover:text-brand active:scale-95 disabled:opacity-40"
          disabled={qty <= 1}
          onClick={() => setQty((q) => Math.max(1, q - 1))}
        >
          <Minus size={13} />
        </button>
        <span className="min-w-6 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
        <button
          aria-label="Increase quantity"
          className="transition hover:border-brand hover:text-brand active:scale-95"
          onClick={() => setQty((q) => Math.min(99, q + 1))}
        >
          <Plus size={13} />
        </button>
        <span className="detail-line-total tabular-nums">${(price * qty).toFixed(2)}</span>
      </div>
      <Button className="h-12 w-full text-[15px]" onClick={add}>
        <ShoppingCart size={18} /> Add to cart
      </Button>
      {notice && <p className="detail-notice" aria-live="polite">{notice} <a href="/">View cart on the homepage →</a></p>}
    </div>
  );
}
