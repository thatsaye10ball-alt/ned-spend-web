// NED SPEND — shared product card.
//
// One card, used by the homepage, category pages and the product
// detail page's "You may also like" row, so a product looks the same
// everywhere a shopper sees it.
//
// The look takes the best of the three free templates studied in
// docs/TEMPLATE_SOURCES.md:
//   * Shopco (mohammadoftadeh/next-ecommerce-shopco): square image
//     tile with rounded corners, image zoom on hover, bold title,
//     price + strikethrough compare-at + red discount pill.
//   * OneStopShop (jackblatch/OneStopShop): name, price, and the two
//     actions side by side — Quick View (here "View details") and
//     Add to cart.
//   * Vercel Commerce (vercel/commerce): minimal and clean — thin
//     border, lots of whitespace, no heavy shadow at rest, lift on
//     hover.
//
// The art tile is a real image slot: an <img>-sized square that
// currently holds the seed emoji art. Real supplier photographs slot
// into the same tile later — no fake product photos are generated.
// No ratings, review counts or sales numbers: there are none until
// real customers review or buy. No supplier costs anywhere.
//
// "use client" because the card has Add to cart / Save buttons. It is
// imported by server components too (product detail page), which is
// fine — client components can be rendered from server components.

"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, Plus, Truck } from "lucide-react";
import { Button, buttonVariants } from "./ui/button";
import { Badge } from "./ui/badge";
import { discountPercent, saveAmount } from "../lib/product-display";
import type { InventoryStatusInfo } from "../lib/catalog";

export interface ProductCardData {
  id: string;
  name: string;
  category: string;
  price: number;
  compareAtPrice: number;
  emoji: string;
  tone: string;
  /** First real supplier photo, when supplied — cards use the first
      gallery image. Until then the seed emoji art fills the tile. */
  imageUrl?: string;
  tag?: string;
  blurb?: string;
  availableStock?: number;
  deliveryDaysMin?: number;
  deliveryDaysMax?: number;
  /** From getInventoryStatus(); null when stock is unknown. */
  status: InventoryStatusInfo | null;
}

const stockBadgeVariant = {
  available: "success",
  low_stock: "warning",
  checking: "checking",
  out_of_stock: "destructive",
} as const;

export function ProductCard({
  product: p,
  onAdd,
  onSave,
}: {
  product: ProductCardData;
  /** Add to cart. When absent (e.g. related products on a server
      page), the card shows a "View details" button instead. */
  onAdd?: (id: string) => void;
  onSave?: (id: string) => void;
}) {
  const discount = discountPercent(p.price, p.compareAtPrice);
  const saved = saveAmount(p.price, p.compareAtPrice);
  const outOfStock = p.status?.status === "out_of_stock";
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-[20px] border border-brand-line bg-white shadow-[0_1px_3px_rgba(26,63,112,0.05)] transition-all duration-200 hover:-translate-y-1 hover:border-[#c3d6f7] hover:shadow-[0_16px_34px_rgba(26,63,112,0.10)] active:translate-y-0 ${outOfStock ? "opacity-65" : ""}`}
    >
      <Link
        href={`/product/${p.id}`}
        className={`card-art ${p.tone} relative block aspect-square w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand`}
        aria-label={`View ${p.name}`}
      >
        {onSave && (
          <button
            className="heart"
            aria-label={`Save ${p.name}`}
            onClick={(e) => {
              e.preventDefault();
              onSave(p.id);
            }}
          >
            <Heart size={18} />
          </button>
        )}
        {p.tag && (
          <Badge
            variant="outline"
            className="absolute left-3 top-3 bg-white/90 text-[9px] uppercase tracking-wide"
          >
            {p.tag}
          </Badge>
        )}
        {discount >= 1 && (
          <span
            className={`absolute right-3 ${onSave ? "top-[52px]" : "top-3"} rounded-full bg-[#ff3333] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-[0_2px_8px_rgba(255,51,51,0.35)]`}
            aria-label={`${discount}% off`}
          >
            -{discount}%
          </span>
        )}
        {p.imageUrl ? (
          <Image
            src={p.imageUrl}
            alt={p.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 900px) 33vw, 300px"
            className="object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <>
            <span className="card-emoji relative" aria-hidden="true">{p.emoji}</span>
            <span className="absolute bottom-3 left-3 z-[1] rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide text-[#31527f] shadow-sm ring-1 ring-black/5">
              Supplier photo coming soon
            </span>
          </>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <small className="text-[10px] uppercase tracking-wide text-[#8490a1]">
          {p.category}
        </small>
        <h3 className="my-1.5 line-clamp-2 min-h-9 text-[14px] font-bold leading-snug text-[#25344c]">
          <Link className="text-[#25344c] no-underline hover:text-brand hover:underline" href={`/product/${p.id}`}>
            {p.name}
          </Link>
        </h3>
        {p.blurb && (
          <p className="mb-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{p.blurb}</p>
        )}
        <div className="my-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <strong className="text-[20px] font-extrabold tabular-nums text-[#172b4a]">
            ${p.price.toFixed(2)}
          </strong>
          {discount >= 1 && (
            <>
              <del className="text-[12px] tabular-nums text-[#9ba5b2]">${p.compareAtPrice.toFixed(2)}</del>
              <span className="rounded-full bg-[#ff3333]/10 px-2.5 py-1 text-[10px] font-bold text-[#ff3333]">
                -{discount}%
              </span>
            </>
          )}
        </div>
        {discount >= 1 && (
          <span className="mb-2 text-[11px] font-bold tabular-nums text-[#1d7a3a]">
            Save ${saved.toFixed(2)}
          </span>
        )}
        {p.status && (
          <Badge variant={stockBadgeVariant[p.status.status]} title={p.status.detail} className="mb-2 self-start">
            {p.status.label}
          </Badge>
        )}
        {p.status?.status === "checking" && (
          <p className="mb-1 text-[11px] leading-relaxed text-muted">{p.status.detail}</p>
        )}
        {p.deliveryDaysMin !== undefined && !outOfStock && (
          <p className="mb-2 flex items-center gap-1 text-[11px] text-muted">
            <Truck size={13} className="shrink-0 text-brand" aria-hidden="true" />
            Delivery {p.deliveryDaysMin}–{p.deliveryDaysMax} days
          </p>
        )}
        <div className="mt-auto pt-1">
          {outOfStock ? (
            <Button variant="outline" className="w-full" disabled>
              Out of stock
            </Button>
          ) : onAdd ? (
            <Button className="w-full" onClick={() => onAdd(p.id)}>
              <Plus size={16} /> Add to cart
            </Button>
          ) : (
            <Link href={`/product/${p.id}`} className={buttonVariants({ variant: "outline", className: "w-full" })}>
              View details
            </Link>
          )}
          {onAdd && (
            <Link
              className="mt-2 block text-center text-[11px] font-bold text-brand hover:underline"
              href={`/product/${p.id}`}
            >
              View details →
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
