"use client";
// Quantity selector + Add to cart + Buy now. No pack-size selector.
// Buy now only works in Stripe test mode; otherwise disabled honestly.
import { useState } from "react";
import { Plus, Minus, ShoppingCart, Zap } from "lucide-react";
import { readCart, writeCart, MAX_CART_QTY } from "../../../lib/cart";
import { Button } from "../../../components/ui/button";

export default function AddToCartButton({ slug, name, price, stripeTestEnabled = false }: {
  slug: string; name: string; price: number; stripeTestEnabled?: boolean;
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
  const buyNow = () => { add(); window.location.href = "/checkout"; };
  return (
    <div>
      <div className="quantity detail-qty">
        <span className="mr-1 text-xs font-bold text-[#456184]">Quantity</span>
        <button aria-label="Decrease quantity" className="transition hover:border-brand hover:text-brand active:scale-95 disabled:opacity-40" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus size={13} /></button>
        <span className="min-w-6 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
        <button aria-label="Increase quantity" className="transition hover:border-brand hover:text-brand active:scale-95" onClick={() => setQty((q) => Math.min(99, q + 1))}><Plus size={13} /></button>
        <span className="detail-line-total tabular-nums">${(price * qty).toFixed(2)}</span>
      </div>
      <Button className="h-12 w-full text-[15px]" onClick={add}><ShoppingCart size={18} /> Add to cart</Button>
      <Button variant="outline" className="mt-2 h-12 w-full text-[15px]" onClick={buyNow} disabled={!stripeTestEnabled}>
        <Zap size={18} /> {stripeTestEnabled ? "Buy now — test checkout" : "Buy now — Stripe test setup"}
      </Button>
      {!stripeTestEnabled && <p className="mt-2 text-[11px] leading-relaxed text-muted">Buy now opens once Stripe test keys are configured. Add to cart works now; nothing is charged.</p>}
      {notice && <p className="detail-notice" aria-live="polite">{notice} <a href="/checkout">Review your cart →</a></p>}
    </div>
  );
}
