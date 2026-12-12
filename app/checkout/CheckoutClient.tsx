// NED SPEND — checkout client shell.
//
// Receives its products as props from the server page
// (app/checkout/page.tsx), which fetches the live catalog BEFORE first
// render. Same flicker fix as the homepage: the page used to render
// seed prices, then swap them for live prices after mount. Now the
// first render already shows the final prices and nothing swaps.
//
// Payment stays VISIBLY DISABLED until Stripe is connected (milestone 9).
// No Stripe call, no charge, no order created, no supplier contacted.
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
//
// Styling: Tailwind utilities + shared ui components (PageShell, Input,
// Button, Table). No behaviour changed.

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CreditCard, Lock, Package, ShieldAlert } from "lucide-react";
import { readCart, writeCart, clampQty } from "../../lib/cart";
import { parseCartTransfer, applyCartTransfer } from "../../lib/cart-transfer";
import { prepareOrderDraft } from "../../lib/checkout-draft";
import {
  buildCheckoutSummary,
  formatCents,
} from "../../lib/checkout-summary";
import { Button } from "../../components/ui/button";
import { ProductArt } from "../../components/product-art";
import { Input } from "../../components/ui/input";
import {
  PageShell,
  PageNote,
  FlagNote,
  Field,
  FormGrid,
} from "../../components/ui/page-shell";

export interface CheckoutProduct {
  slug: string;
  name: string;
  priceCents: number;
  emoji: string;
  tone: string;
  category: string;
}

export default function CheckoutPage({ initialProducts, liveCatalog, stripeTestEnabled = false }: { initialProducts: CheckoutProduct[]; liveCatalog: boolean; stripeTestEnabled?: boolean }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  // Products arrive as props from the server — they are never swapped
  // after mount, so prices cannot flicker.
  const [products] = useState<CheckoutProduct[]>(initialProducts);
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
  const [draftRef, setDraftRef] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [transferredCount, setTransferredCount] = useState(0);
  const checkoutAttempt = useRef<{ signature: string; key: string } | null>(null);

  useEffect(() => {
    // Ploy cart carry-over: ?source=ploy&cart=slug:qty,... replaces the
    // stored cart once, then the params are stripped so a refresh or
    // shared link never re-applies (or leaks) the cart. Prices are
    // re-resolved from the backend catalog below; unknown slugs warn.
    const params = new URLSearchParams(window.location.search);
    const lines = parseCartTransfer(params.get("cart"));
    const { cart: next, applied, itemCount } = applyCartTransfer(readCart(), lines);
    if (applied) {
      writeCart(next);
      setTransferredCount(itemCount);
      params.delete("cart");
      params.delete("source");
      const qs = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
    }
    setCart(next);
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

  const unknownSlugs = useMemo(() => {
    const known = new Set(products.map((p) => p.slug));
    return Object.keys(cart).filter((slug) => cart[slug] > 0 && !known.has(slug));
  }, [cart, products]);
  const setQty = (slug: string, qty: number) => {
    setCart((c) => { const next = { ...c, [slug]: clampQty(qty) }; writeCart(next); return next; });
    setBlocked(false);
  };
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const draft = prepareOrderDraft(
      lines.map((l) => ({ priceCents: l.product.priceCents, quantity: l.qty })),
      address,
    );
    setAddressErrors(draft.errors);
    setDraftRef(draft.draftReference);
    if (!stripeTestEnabled) {
      // Hard stop: no charge, no order, no supplier call, no fake success.
      setBlocked(true);
      return;
    }
    if (draft.errors.length) { setBlocked(false); return; }
    setPaying(true); setPayError(null); setBlocked(false);
    try {
      const signature = lines.map((l) => `${l.product.slug}x${l.qty}`).sort().join(",");
      if (checkoutAttempt.current?.signature !== signature) {
        checkoutAttempt.current = { signature, key: crypto.randomUUID() };
      }
      const res = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": checkoutAttempt.current.key },
        // Slugs + quantities only — server validates prices from catalog.
        body: JSON.stringify({ items: lines.map((l) => ({ slug: l.product.slug, quantity: l.qty })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "Could not start checkout.");
      window.location.href = data.url;
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Could not start checkout. Nothing was charged.");
      setPaying(false);
    }
  };

  const set = (key: keyof typeof address) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setAddress((a) => ({ ...a, [key]: e.target.value }));

  return (
    <PageShell backHref="/" backLabel="← Back to storefront" eyebrow="NED SPEND · CHECKOUT" title="Checkout">
      <PageNote>
        {liveCatalog
          ? "Prices from the live catalog."
          : "Prices from the seed catalog — the live catalog loads when Supabase products are available."}{" "}
        Shipping is a flat $5.99 estimate and tax is $0 until a carrier
        quote and a tax provider are connected.
      </PageNote>

      {transferredCount > 0 && (
        <div role="status" className="mt-4 rounded-lg border border-[#bcd8f5] bg-[#eef5fd] p-4 text-[13px] text-[#174a7c]">
          Your cart ({transferredCount} item{transferredCount === 1 ? "" : "s"}) was brought over from the NED SPEND storefront. Review it below before paying.
        </div>
      )}
      {unknownSlugs.length > 0 && (
        <div role="alert" className="mt-4 rounded-lg border border-[#f5d98a] bg-[#fff8e6] p-4 text-[13px] text-[#7a5b12]">
          {unknownSlugs.length} cart item(s) are no longer in the catalog and cannot be checked out.{" "}
          <button type="button" className="font-bold underline" onClick={() => unknownSlugs.forEach((s) => setQty(s, 0))}>Remove them</button>
        </div>
      )}
      {summary.isEmpty ? (
        <div className="py-11 text-center text-[#7c899c]">
          <p>Your cart is empty — there is nothing to check out.</p>
          <Link href="/" className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-brand px-5 py-3 text-sm font-bold text-white no-underline shadow-primary hover:bg-brand-deep">
            Continue shopping
          </Link>
        </div>
      ) : (
        <form onSubmit={submit}>
          {/* Checkout steps (Shopco-style): items and shipping are
              completable here; payment is step 3 and stays disabled
              until Stripe is connected. */}
          <ol className="mt-4 flex items-center gap-2 text-[12px] font-bold text-[#68758a] max-[640px]:flex-wrap">
            <li className="flex items-center gap-2 text-brand"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-[11px] text-white">1</span> Your items</li>
            <li aria-hidden="true" className="h-px w-8 bg-brand-line" />
            <li className="flex items-center gap-2 text-brand"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-[11px] text-white">2</span> Shipping address</li>
            <li aria-hidden="true" className="h-px w-8 bg-brand-line" />
            <li className="flex items-center gap-2 text-[#9ba5b2]"><span className="grid h-6 w-6 place-items-center rounded-full bg-[#e7edf5] text-[11px]">3</span> Payment{stripeTestEnabled ? " — Stripe test mode" : " — disabled"}</li>
          </ol>
          <div className="mt-4 grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section>
              <h3 className="my-4 flex items-center gap-2 font-display text-base font-extrabold text-[#142a4c]">
                <Package size={16} /> Your items ({summary.itemCount})
              </h3>
              <div className="overflow-hidden rounded-[14px] border border-brand-line bg-white">
                {lines.map(({ product, qty }) => (
                  <div key={product.slug} className="flex flex-wrap items-center gap-3 border-b border-brand-line px-4 py-3 last:border-b-0">
                    <span className="h-[52px] w-[64px] shrink-0 overflow-hidden rounded-[8px] border border-brand-line"><ProductArt category={product.category} className="h-full w-full" /></span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-[13px] text-[#172b4a]">{product.name}</b>
                      <small className="text-[11px] text-muted">{product.category}</small>
                    </span>
                    <span className="quantity" aria-label={`Quantity for ${product.name}`}>
                      <button type="button" aria-label={`Decrease quantity of ${product.name}`} onClick={() => setQty(product.slug, qty - 1)}>−</button>
                      <span className="tabular-nums">{qty}</span>
                      <button type="button" aria-label={`Increase quantity of ${product.name}`} onClick={() => setQty(product.slug, qty + 1)}>+</button>
                    </span>
                    <button type="button" className="remove" onClick={() => setQty(product.slug, 0)}>Remove</button>
                    <b className="text-[13px] text-[#172b4a]">{formatCents(product.priceCents * qty)}</b>
                  </div>
                ))}
              </div>

              <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Shipping address</h3>
              <FormGrid>
                <Field label="Full name">
                  <Input value={address.name} onChange={set("name")} placeholder="Your full name" autoComplete="name" />
                </Field>
                <Field label="Street address">
                  <Input value={address.line1} onChange={set("line1")} placeholder="Street address" autoComplete="street-address" />
                </Field>
                <Field label="Apt / suite (optional)">
                  <Input value={address.line2} onChange={set("line2")} placeholder="Apt / suite" />
                </Field>
                <Field label="City">
                  <Input value={address.city} onChange={set("city")} placeholder="City" autoComplete="address-level2" />
                </Field>
                <Field label="State">
                  <Input value={address.state} onChange={set("state")} placeholder="CA" maxLength={2} autoComplete="address-level1" />
                </Field>
                <Field label="ZIP / postal code">
                  <Input value={address.postalCode} onChange={set("postalCode")} placeholder="95835" inputMode="numeric" autoComplete="postal-code" />
                </Field>
              </FormGrid>
              {addressErrors.length > 0 && (
                <div role="alert"><FlagNote>⚠ {addressErrors.join(" ")}</FlagNote></div>
              )}
              <PageNote>
                Your address is only used to show this summary. It is not
                sent anywhere — no order is created until payments are
                connected.
              </PageNote>
            </section>

            <aside className="rounded-[10px] border border-brand-line bg-[#fbfdff] p-5 lg:sticky lg:top-4">
              <h3 className="font-display text-base font-extrabold text-[#142a4c]">Order summary</h3>
              <div className="flex justify-between py-[7px] text-[13px] text-[#33445d]">
                <span>Subtotal ({summary.itemCount} items)</span>
                <b>{formatCents(summary.subtotalCents)}</b>
              </div>
              <div className="flex justify-between py-[7px] text-[13px] text-[#33445d]">
                <span>Shipping (flat estimate)</span>
                <b>{formatCents(summary.shippingCents)}</b>
              </div>
              <div className="flex justify-between py-[7px] text-[13px] text-[#33445d]">
                <span>Tax</span>
                <b>{formatCents(summary.taxCents)}</b>
              </div>
              <div className="mt-2 flex justify-between border-t border-brand-line pt-3 text-[15px] text-[#172b4a]">
                <span>Total</span>
                <b>{formatCents(summary.totalCents)}</b>
              </div>

              <div className="my-4 rounded-lg border border-dashed border-[#d6e2f3] bg-brand-pale p-3.5 text-[#456184]">
                <CreditCard size={18} />
                <b className="my-1.5 block text-[13px] text-[#263d5c]">{stripeTestEnabled ? "Payment — Stripe test mode" : "Payment — disabled"}</b>
                <p className="m-0 text-xs leading-relaxed">
                  {stripeTestEnabled
                    ? "You will pay on Stripe's hosted checkout with a test card. No real money moves and no supplier order is placed."
                    : "Stripe account is submitted; test keys are not configured yet, so no payment can be taken and no card details are collected or stored on this page."}
                </p>
              </div>

              <Button className="w-full" type="submit" disabled={paying}>
                <Lock size={15} /> {paying ? "Opening Stripe…" : stripeTestEnabled ? `Pay (test) — ${formatCents(summary.totalCents)}` : `Place order — ${formatCents(summary.totalCents)}`}
              </Button>
              {payError && <p role="alert" className="my-3 text-[12px] font-bold text-[#b3261e]">{payError}</p>}
              <p className="my-3 text-[11px] leading-relaxed text-muted">
                {stripeTestEnabled
                  ? "Test mode only. Prices are re-validated on the server before Stripe opens."
                  : "Placing the order is blocked until Stripe test keys are configured. Nothing will be charged and no order will be sent to a supplier."}
              </p>
            </aside>
          </div>

          {blocked && (
            <div className="mt-[22px] flex gap-3 rounded-lg border border-[#f5d98a] bg-[#fff8e6] p-4 text-[#7a5b12]" role="alert">
              <ShieldAlert size={18} className="shrink-0" />
              <div>
                <b className="text-[13px]">Stripe test keys not configured yet — checkout cannot complete.</b>
                <p className="mt-1.5 text-xs leading-relaxed">
                  No payment was taken, no order was created, and nothing
                  was sent to a supplier. Your cart is unchanged.{draftRef ? ` Order draft prepared (${draftRef}) — not placed, not an order number.` : ""} The
                  Stripe account is submitted; checkout opens in test mode
                  once the owner adds test keys in Vercel (docs/STRIPE_SETUP.md).
                </p>
              </div>
            </div>
          )}
        </form>
      )}
    </PageShell>
  );
}
