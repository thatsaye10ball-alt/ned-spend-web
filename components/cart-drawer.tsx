"use client";

// NED SPEND — DoorDash-style cart drawer, original NED SPEND branding.
//
// Familiar delivery-app cart patterns the user asked for: slide-in
// right panel on desktop, full-screen sheet on mobile, store header
// row (teddy logo + NED SPEND), item rows with thumbnail / title /
// options / price / pill quantity stepper / remove, "Add more items",
// subtotal + honest delivery/tax lines (calculated at checkout, never
// invented), genuine compare-at savings only, promo field present but
// disabled until promo codes exist, and a big rounded checkout button
// carrying the subtotal, pinned in a sticky footer.
//
// No DoorDash logo, name, assets or red: NED SPEND blue/white only.
// Checkout still hard-stops on /checkout until Stripe is connected —
// this drawer creates no order and charges nothing.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Truck,
  Tag,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { ProductArt } from "./product-art";
import { buildCartSummary, formatMoney } from "../lib/cart-summary";
import type { Product } from "../lib/storefront-products";

export function CartDrawer({
  open,
  onClose,
  onShopNow,
  cart,
  products,
  onChangeQty,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  /** Close and take the shopper back to the product grid. */
  onShopNow: () => void;
  cart: Record<string, number>;
  products: Product[];
  onChangeQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
}) {
  const [closing, setClosing] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    timerRef.current = setTimeout(() => {
      setClosing(false);
      onClose();
    }, 230);
  };

  // Escape closes; body scroll locks while the sheet is up; focus
  // lands on the close button so keyboard users start inside.
  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
      if (e.key === "Tab" && panelRef.current) {
        const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused.current?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  if (!open) return null;

  const summary = buildCartSummary(cart, products);
  const lines = products.filter((p) => (cart[p.id] || 0) > 0);
  const isEmpty = summary.count === 0;

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-end bg-[#10213d]/60 backdrop-blur-[2px] ${
        closing ? "cart-backdrop-out" : "cart-backdrop-in"
      }`}
      onClick={requestClose}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        onClick={(e) => e.stopPropagation()}
        className={`flex h-full w-full flex-col bg-white shadow-[-12px_0_40px_rgba(16,33,61,0.25)] sm:w-[440px] sm:max-w-[440px] ${
          closing ? "cart-sheet-out" : "cart-sheet-in"
        }`}
      >
        {/* Store header row — teddy logo + NED SPEND, like a
            delivery-app store cart header. */}
        <div className="shrink-0 border-b border-brand-line px-5 pb-4 pt-4">
          <div className="flex items-start gap-3">
            <span className="relative shrink-0 overflow-hidden rounded-[12px] bg-white ring-1 ring-black/5">
              <Image
                src="/ned-spend-logo.png"
                alt="NED SPEND teddy bear logo"
                width={46}
                height={46}
                className="h-[46px] w-[46px] object-cover"
              />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="m-0 truncate font-display text-[19px] font-extrabold leading-tight tracking-tight text-ink">
                NED SPEND
              </h2>
              <p className="m-0 mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
                <Truck size={14} className="shrink-0 text-brand-deep" />
                {isEmpty
                  ? "Supplier-direct delivery, tracked to your door"
                  : summary.deliveryEstimate
                    ? `Delivery estimate ${summary.deliveryEstimate} · supplier-direct`
                    : "Delivery calculated at checkout · supplier-direct"}
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close cart"
              onClick={requestClose}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-0 bg-[#eef2f8] text-[#33445d] transition-colors hover:bg-[#dfe8f5] active:scale-95"
            >
              <X size={18} />
            </button>
          </div>
          {!isEmpty && (
            <p className="mb-0 mt-3 text-[13px] font-semibold text-ink" aria-live="polite">
              Your cart · {summary.count} item{summary.count === 1 ? "" : "s"}
            </p>
          )}
        </div>

        {isEmpty ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-brand-soft text-brand-deep">
              <ShoppingBag size={36} />
            </span>
            <h3 className="mb-0 mt-5 font-display text-[20px] font-extrabold text-ink">
              Your cart is empty
            </h3>
            <p className="mb-0 mt-1.5 max-w-[280px] text-[13px] leading-relaxed text-muted">
              Add something you love and it will show up here, ready for
              checkout.
            </p>
            <button
              type="button"
              onClick={() => {
                setClosing(false);
                onShopNow();
              }}
              className="mt-6 h-[52px] w-full max-w-[320px] rounded-full border-0 bg-brand text-[16px] font-bold text-white shadow-primary transition-all hover:bg-brand-deep active:scale-[0.98]"
            >
              Shop now
            </button>
          </div>
        ) : (
          <>
            {/* Scrolling item list */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5">
              <ul className="m-0 list-none p-0">
                {lines.map((p) => {
                  const qty = cart[p.id];
                  const lineCents = Math.round(p.price * 100) * qty;
                  const compareCents =
                    p.oldPrice > p.price
                      ? Math.round(p.oldPrice * 100) * qty
                      : null;
                  return (
                    <li
                      key={p.id}
                      className="flex gap-3.5 border-b border-brand-line py-4"
                    >
                      <Link
                        href={`/product/${p.id}`}
                        aria-label={`View ${p.name}`}
                        className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[12px] border border-brand-line bg-brand-pale"
                      >
                        <ProductArt category={p.category} className="h-full w-full" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-2">
                          <Link
                            href={`/product/${p.id}`}
                            className="min-w-0 flex-1 text-[14px] font-bold leading-snug text-ink no-underline hover:text-brand-deep"
                          >
                            {p.name}
                          </Link>
                          <div className="shrink-0 text-right">
                            <span className="block text-[14px] font-extrabold tabular-nums text-ink">
                              {formatMoney(lineCents)}
                            </span>
                            {compareCents !== null && (
                              <del className="block text-[11px] tabular-nums text-[#9ba5b2]">
                                {formatMoney(compareCents)}
                              </del>
                            )}
                          </div>
                        </div>
                        <p className="mb-0 mt-0.5 truncate text-[12px] text-muted">
                          {p.category}
                          {p.tag ? ` · ${p.tag}` : ""} ·{" "}
                          {formatMoney(Math.round(p.price * 100))} each
                        </p>
                        <div className="mt-2.5 flex items-center gap-3">
                          {/* Pill quantity stepper */}
                          <div className="flex items-center rounded-full bg-[#eef2f8] p-1">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${p.name}`}
                              onClick={() => onChangeQty(p.id, -1)}
                              className="grid h-8 w-8 place-items-center rounded-full border-0 bg-white text-brand-deep shadow-sm transition-all hover:bg-brand-soft active:scale-90"
                            >
                              <Minus size={15} />
                            </button>
                            <span
                              className="min-w-[34px] text-center text-[14px] font-bold tabular-nums text-ink"
                              aria-label={`Quantity ${qty}`}
                            >
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${p.name}`}
                              onClick={() => onChangeQty(p.id, 1)}
                              className="grid h-8 w-8 place-items-center rounded-full border-0 bg-white text-brand-deep shadow-sm transition-all hover:bg-brand-soft active:scale-90"
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${p.name} from cart`}
                            onClick={() => onRemove(p.id)}
                            className="flex items-center gap-1 border-0 bg-transparent p-1 text-[12px] font-semibold text-[#8a96a7] transition-colors hover:text-[#c0392b]"
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
                {summary.unknownSlugs.map((slug) => (
                  <li
                    key={slug}
                    className="flex items-center gap-3.5 border-b border-brand-line py-4"
                  >
                    <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[12px] border border-dashed border-[#c3d6f7] bg-brand-pale text-muted">
                      <ShoppingBag size={24} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 text-[14px] font-bold text-ink">
                        Item no longer in the catalog
                      </p>
                      <p className="mb-0 mt-0.5 text-[12px] text-muted">
                        It can&apos;t be checked out — remove it to continue.
                      </p>
                      <button
                        type="button"
                        aria-label="Remove unavailable item from cart"
                        onClick={() => onRemove(slug)}
                        className="mt-2 flex items-center gap-1 border-0 bg-transparent p-0 text-[12px] font-semibold text-[#8a96a7] transition-colors hover:text-[#c0392b]"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => {
                  setClosing(false);
                  onShopNow();
                }}
                className="flex w-full items-center gap-2 border-0 bg-transparent px-0 py-4 text-left text-[14px] font-bold text-brand-deep transition-colors hover:text-brand"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft">
                  <Plus size={16} />
                </span>
                Add more items
                <ChevronRight size={16} className="ml-auto text-[#9ba5b2]" />
              </button>

              {/* Promo — honest disabled state until codes exist. */}
              <div className="mb-5 rounded-[14px] border border-brand-line bg-brand-pale p-3.5">
                <label
                  htmlFor="cart-promo"
                  className="flex items-center gap-1.5 text-[12px] font-bold text-ink"
                >
                  <Tag size={14} className="text-brand-deep" /> Promo code
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="cart-promo"
                    type="text"
                    disabled
                    placeholder="Enter promo code"
                    className="h-11 min-w-0 flex-1 rounded-full border border-brand-line bg-white px-4 text-[13px] text-muted placeholder:text-[#9ba5b2] disabled:cursor-not-allowed disabled:opacity-70"
                  />
                  <button
                    type="button"
                    disabled
                    className="h-11 shrink-0 cursor-not-allowed rounded-full border-0 bg-[#c9d8ee] px-5 text-[13px] font-bold text-white"
                  >
                    Apply
                  </button>
                </div>
                <p className="mb-0 mt-2 text-[11px] leading-relaxed text-muted">
                  Promo codes aren&apos;t available yet — prices shown are
                  already the deal prices.
                </p>
              </div>
            </div>

            {/* Sticky footer summary + big rounded checkout button */}
            <div className="shrink-0 border-t border-brand-line bg-white px-5 pb-5 pt-4 shadow-[0_-8px_24px_rgba(20,36,58,0.06)]">
              <dl className="m-0 space-y-1.5 text-[13px]">
                <div className="flex items-baseline justify-between">
                  <dt className="text-muted">Subtotal</dt>
                  <dd className="m-0 font-bold tabular-nums text-ink">
                    {formatMoney(summary.subtotalCents)}
                  </dd>
                </div>
                {summary.savingsCents > 0 && (
                  <div className="flex items-baseline justify-between">
                    <dt className="font-semibold text-[#0a7d42]">
                      You&apos;re saving vs compare-at prices
                    </dt>
                    <dd className="m-0 font-bold tabular-nums text-[#0a7d42]">
                      −{formatMoney(summary.savingsCents)}
                    </dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between">
                  <dt className="text-muted">Delivery</dt>
                  <dd className="m-0 text-[12px] font-semibold text-muted">
                    {summary.deliveryEstimate
                      ? `Estimate ${summary.deliveryEstimate} · cost at checkout`
                      : "Calculated at checkout"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-muted">Taxes &amp; fees</dt>
                  <dd className="m-0 text-[12px] font-semibold text-muted">
                    Calculated at checkout
                  </dd>
                </div>
              </dl>
              <Link
                href="/checkout"
                className="mt-4 flex h-[56px] w-full items-center justify-between rounded-full bg-brand px-6 text-white no-underline shadow-primary transition-all hover:bg-brand-deep active:scale-[0.99]"
              >
                <span className="text-[16px] font-bold">Go to checkout</span>
                <span className="text-[16px] font-extrabold tabular-nums">
                  {formatMoney(summary.subtotalCents)}
                </span>
              </Link>
              <p className="mb-0 mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-muted">
                <ShieldCheck size={13} className="shrink-0 text-brand-deep" />
                Stripe test checkout is being set up — live checkout stays off until verified — no
                charge until then.
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
