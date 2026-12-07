// NED SPEND — checkout page (client component).
//
// Cart summary + shipping address + order summary, with the payment
// step VISIBLY DISABLED until Stripe is connected (milestone 9).
//
// What this page does NOT do:
//   * No Stripe call, no charge, no payment data collected or stored —
//     there is no card form at all, only a disabled payment panel.
//   * No order is created, no order is sent to any supplier, and the
//     cart is not cleared. Submitting stops at a clear
//     "Stripe not connected yet" state, never a fake success.
//   * Shipping is a flat $5.99 estimate and tax is $0 until a carrier
//     quote / tax provider lands — the page says so (see
//     lib/checkout-summary.ts).
//
// The cart is the same localStorage cart ("ned-spend-cart") the homepage
// and product pages share. Prices resolve from the live catalog when
// Supabase is configured, otherwise the seed catalog.

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CreditCard, Lock, Package, ShieldAlert } from "lucide-react";
import { SEED_PRODUCTS } from "../../lib/seed-products";
import {
  fetchActiveProducts,
  isSupabaseConfigured,
} from "../../lib/supabase";
import { readCart } from "../../lib/cart";
import {
  buildCheckoutSummary,
  formatCents,
} from "../../lib/checkout-summary";

interface CheckoutProduct {
  slug: string;
  name: string;
  priceCents: number;
  emoji: string;
  tone: string;
  category: string;
}

const seedAsCheckout: CheckoutProduct[] = SEED_PRODUCTS.map((p) => ({
  slug: p.slug,
  name: p.name,
  priceCents: Math.round(p.price * 100),
  emoji: p.emoji,
  tone: p.tone,
  category: p.category,
}));

export default function CheckoutPage() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<CheckoutProduct[]>(seedAsCheckout);
  const [liveCatalog, setLiveCatalog] = useState(false);
  const [address, setAddress] = useState({
    name: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
  });
  const [addressErrors, setAddressErrors] = useState<string[]>([]);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    setCart(readCart());
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    fetchActiveProducts().then((rows) => {
      if (!rows) return;
      setProducts(
        rows.map((r) => ({
          slug: r.slug,
          name: r.name,
          priceCents: r.price_cents,
          emoji: "🛍️",
          tone: "blue",
          category: r.categories?.name ?? "Home & Kitchen",
        })),
      );
      setLiveCatalog(true);
    });
  }, []);

  const lines = useMemo(() => {
    const bySlug = new Map(products.map((p) => [p.slug, p]));
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([slug, qty]) => ({ product: bySlug.get(slug), qty }))
      .filter(
        (l): l is { product: CheckoutProduct; qty: number } =>
          Boolean(l.product),
      );
  }, [cart, products]);

  const summary = useMemo(
    () =>
      buildCheckoutSummary(
        lines.map((l) => ({
          priceCents: l.product.priceCents,
          quantity: l.qty,
        })),
      ),
    [lines],
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];
    if (!address.name.trim()) errors.push("Full name is required.");
    if (!address.line1.trim()) errors.push("Street address is required.");
    if (!address.city.trim()) errors.push("City is required.");
    if (!address.state.trim()) errors.push("State is required.");
    if (!address.postalCode.trim()) errors.push("ZIP / postal code is required.");
    setAddressErrors(errors);
    // Payments are not connected. This is the hard stop: no charge, no
    // order, no supplier call, no fake success — the shopper sees
    // exactly why checkout cannot complete yet.
    setBlocked(true);
  };

  const set = (key: keyof typeof address) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setAddress((a) => ({ ...a, [key]: e.target.value }));

  return (
    <main className="admin-wrap">
      <p>
        <Link href="/">← Back to storefront</Link>
      </p>
      <span className="eyebrow blue">NED SPEND · CHECKOUT</span>
      <h2>Checkout</h2>
      <p className="admin-note">
        {liveCatalog
          ? "Prices from the live catalog."
          : "Prices from the seed catalog — the live catalog loads when Supabase products are available."}{" "}
        Shipping is a flat $5.99 estimate and tax is $0 until a carrier
        quote and a tax provider are connected.
      </p>

      {summary.isEmpty ? (
        <div className="empty">
          <p>Your cart is empty — there is nothing to check out.</p>
          <Link href="/" className="primary">
            Continue shopping
          </Link>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="checkout-grid">
            <section>
              <h3>
                <Package size={16} /> Your items ({summary.itemCount})
              </h3>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map(({ product, qty }) => (
                    <tr key={product.slug}>
                      <td>
                        {product.emoji} {product.name}
                        <br />
                        <small>{product.category}</small>
                      </td>
                      <td>{qty}</td>
                      <td>{formatCents(product.priceCents * qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h3>Shipping address</h3>
              <div className="form-grid">
                <label className="form-field">
                  Full name
                  <input value={address.name} onChange={set("name")} placeholder="Your full name" autoComplete="name" />
                </label>
                <label className="form-field">
                  Street address
                  <input value={address.line1} onChange={set("line1")} placeholder="Street address" autoComplete="street-address" />
                </label>
                <label className="form-field">
                  Apt / suite (optional)
                  <input value={address.line2} onChange={set("line2")} placeholder="Apt / suite" />
                </label>
                <label className="form-field">
                  City
                  <input value={address.city} onChange={set("city")} placeholder="City" autoComplete="address-level2" />
                </label>
                <label className="form-field">
                  State
                  <input value={address.state} onChange={set("state")} placeholder="State" autoComplete="address-level1" />
                </label>
                <label className="form-field">
                  ZIP / postal code
                  <input value={address.postalCode} onChange={set("postalCode")} placeholder="ZIP / postal code" autoComplete="postal-code" />
                </label>
              </div>
              {addressErrors.length > 0 && (
                <p className="admin-flag">
                  ⚠ {addressErrors.join(" ")}
                </p>
              )}
              <p className="admin-note">
                Your address is only used to show this summary. It is not
                sent anywhere — no order is created until payments are
                connected.
              </p>
            </section>

            <aside className="checkout-summary">
              <h3>Order summary</h3>
              <div className="summary-row">
                <span>Subtotal ({summary.itemCount} items)</span>
                <b>{formatCents(summary.subtotalCents)}</b>
              </div>
              <div className="summary-row">
                <span>Shipping (flat estimate)</span>
                <b>{formatCents(summary.shippingCents)}</b>
              </div>
              <div className="summary-row">
                <span>Tax</span>
                <b>{formatCents(summary.taxCents)}</b>
              </div>
              <div className="summary-row total">
                <span>Total</span>
                <b>{formatCents(summary.totalCents)}</b>
              </div>
              <p className="summary-note">
                Smart-pricing check: at this total the store would pay an
                estimated {formatCents(summary.paymentFeeEstimateCents)} in
                payment processing (2.9%) and hold a{" "}
                {formatCents(summary.expectedRefundEstimateCents)} refund
                reserve (2%). Those are store costs, not charges to you —
                the price already covers them and never drops below the
                minimum-profit floor.
              </p>

              <div className="payment-disabled">
                <CreditCard size={18} />
                <b>Payment — disabled</b>
                <p>
                  Stripe is not connected yet, so no payment method can be
                  taken and no card details are collected or stored on this
                  page.
                </p>
              </div>

              <button className="primary full" type="submit">
                <Lock size={15} /> Place order — {formatCents(summary.totalCents)}
              </button>
              <p className="summary-note">
                Placing the order is blocked until Stripe is connected.
                Nothing will be charged and no order will be sent to a
                supplier.
              </p>
            </aside>
          </div>

          {blocked && (
            <div className="blocked-panel" role="alert">
              <ShieldAlert size={18} />
              <div>
                <b>Stripe not connected yet — checkout cannot complete.</b>
                <p>
                  No payment was taken, no order was created, and nothing
                  was sent to a supplier. Your cart is unchanged. Checkout
                  opens once a Stripe account is connected (milestone 9) —
                  that step needs the account owner.
                </p>
              </div>
            </div>
          )}
        </form>
      )}
    </main>
  );
}
