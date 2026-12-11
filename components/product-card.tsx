// NED SPEND — shared product card.
//
// One dense retail card, used by the homepage, category pages and
// the product detail page's related row. Temu/Amazon density:
// full-bleed product tile, red price, genuine discount badge,
// two-line title, delivery/stock line, compact add button.
//
// The tile is a real image slot. Until an authorized supplier photo
// exists it shows the original department illustration
// (components/product-art.tsx) with a "Supplier photo coming soon"
// label — never a fake photo, never an emoji. No ratings, review
// counts or sales numbers until real customers produce them. No
// supplier costs anywhere.

"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, Plus, Truck } from "lucide-react";
import { Button, buttonVariants } from "./ui/button";
import { ProductArt } from "./product-art";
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
      gallery image. Until then the department illustration fills
      the tile. */
  imageUrl?: string;
  imageAlt?: string;
  tag?: string;
  blurb?: string;
  availableStock?: number;
  deliveryDaysMin?: number;
  deliveryDaysMax?: number;
  /** From getInventoryStatus(); null when stock is unknown. */
  status: InventoryStatusInfo | null;
}

const PRICE_RED = "#e62e04";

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
  const dollars = Math.floor(p.price);
  const cents = Math.round((p.price - dollars) * 100).toString().padStart(2, "0");
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-[16px] border border-brand-line bg-white shadow-[0_2px_10px_rgba(20,36,58,0.05)] transition-all duration-200 hover:-translate-y-1 hover:border-[#b9d2f2] hover:shadow-[0_16px_34px_rgba(20,36,58,0.14)] active:translate-y-0 ${outOfStock ? "opacity-65" : ""}`}
    >
      <Link
        href={`/product/${p.id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-brand-pale focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
        aria-label={`View ${p.name}`}
      >
        {p.imageUrl ? (
          <Image
            src={p.imageUrl}
            alt={p.imageAlt || p.name}
            unoptimized={p.imageUrl.startsWith("https://")}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 900px) 33vw, 300px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <>
            <ProductArt
              category={p.category}
              label={`${p.name} illustration — supplier photo coming soon`}
              className="h-full w-full transition-transform duration-500 group-hover:scale-[1.05]"
            />
            <span className="absolute bottom-1.5 left-1.5 rounded bg-navy/75 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-white">
              Illustration · supplier photo soon
            </span>
          </>
        )}
        {discount >= 1 && (
          <span
            className="absolute left-0 top-2 rounded-r-full py-0.5 pl-2 pr-2.5 text-[11px] font-extrabold text-white shadow-sm"
            style={{ background: PRICE_RED }}
            aria-label={`${discount}% off`}
          >
            -{discount}%
          </span>
        )}
        {p.tag && discount < 1 && (
          <span className="absolute left-0 top-2 rounded-r-full bg-brand-deep py-0.5 pl-2 pr-2.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-sm">
            {p.tag}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <span className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-brand-deep">{p.category}</span>
        <h3 className="m-0 line-clamp-2 min-h-[34px] text-[13px] font-medium leading-[1.3] text-ink">
          <Link className="text-ink no-underline hover:text-brand-deep hover:underline" href={`/product/${p.id}`}>
            {p.name}
          </Link>
        </h3>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
          <strong className="tabular-nums leading-none" style={{ color: PRICE_RED }} aria-label={`$${p.price.toFixed(2)}`}>
            <span className="align-top text-[12px] font-bold">$</span>
            <span className="text-[20px] font-extrabold tracking-tight">{dollars}</span>
            <span className="align-top text-[12px] font-bold">.{cents}</span>
          </strong>
          {discount >= 1 && (
            <del className="text-[11px] tabular-nums text-[#9ba5b2]">${p.compareAtPrice.toFixed(2)}</del>
          )}
        </div>
        {discount >= 1 && (
          <span className="mt-1 w-fit rounded-full bg-[#e7f6ec] px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-[#1d7a3a]">
            Save ${saved.toFixed(2)} ({discount}% off)
          </span>
        )}
        {p.blurb && <p className="m-0 mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-muted">{p.blurb}</p>}
        <p className="m-0 mt-1 flex items-center gap-1 text-[11px] leading-snug text-muted">
          <Truck size={12} className="shrink-0 text-brand-deep" aria-hidden="true" />
          {p.deliveryDaysMin !== undefined && !outOfStock
            ? `Delivery ${p.deliveryDaysMin}–${p.deliveryDaysMax} days`
            : p.status
              ? p.status.label
              : "Supplier-direct delivery"}
        </p>
        {p.status?.status === "checking" && p.deliveryDaysMin !== undefined && (
          <p className="m-0 mt-0.5 text-[10.5px] leading-snug text-[#b3541e]">{p.status.label} — confirming stock</p>
        )}
        <div className="mt-auto flex items-center gap-1.5 pt-2">
          {outOfStock ? (
            <Button variant="outline" size="sm" className="h-10 flex-1 rounded-full text-[12.5px] font-bold" disabled>
              Out of stock
            </Button>
          ) : onAdd ? (
            <Button size="sm" className="h-10 flex-1 rounded-full text-[12.5px] font-bold shadow-primary active:scale-[0.98]" onClick={() => onAdd(p.id)}>
              <Plus size={14} /> Add to cart
            </Button>
          ) : (
            <Link href={`/product/${p.id}`} className={buttonVariants({ variant: "outline", size: "sm", className: "h-10 flex-1 rounded-full text-[12.5px] font-bold" })}>
              View details
            </Link>
          )}
          {onSave && (
            <button
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-brand-line bg-white text-[#68758a] transition-all hover:border-[#b9d2f2] hover:text-brand-deep active:scale-90"
              aria-label={`Save ${p.name}`}
              onClick={() => onSave(p.id)}
            >
              <Heart size={15} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
