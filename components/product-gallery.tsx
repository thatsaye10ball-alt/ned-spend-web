// NED SPEND — product image gallery (product detail pages).
//
// Shopco/Amazon-style gallery: big square tile, thumbnail strip,
// prev/next arrows, counter, swipe on mobile, arrow keys when
// focused, hover zoom on desktop and tap-to-zoom on touch.
//
// Slots come from lib/product-gallery.ts: real supplier photos when a
// product has them; until then the seed art first, then clearly
// marked "Photo coming soon" placeholder slots (one per bundle item).
// No fake or generated product photos — placeholders say so plainly.

"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageIcon, ZoomIn } from "lucide-react";
import { ProductArt } from "./product-art";
import {
  buildGallerySlots,
  clampGalleryIndex,
  nextGalleryIndex,
  type GallerySlot,
} from "../lib/product-gallery";

function SlotFace({ slot, zoomed, category }: { slot: GallerySlot; zoomed: boolean; category?: string }) {
  if (slot.kind === "image") {
    return (
      <Image
        src={slot.src}
        alt={slot.label}
        unoptimized={slot.src.startsWith("https://")}
        fill
        sizes="(max-width: 768px) 100vw, 600px"
        className={`object-cover transition-transform duration-500 ${zoomed ? "scale-150" : "group-hover/gallery:scale-110"}`}
      />
    );
  }
  if (slot.kind === "art") {
    return (
      <span className={`absolute inset-0 transition-transform duration-500 ${zoomed ? "scale-150" : ""}`}>
        <ProductArt category={category ?? ""} className="h-full w-full" />
        <span className="absolute bottom-3 left-3 rounded bg-navy/75 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-white">
          Illustration — authorized supplier photo coming soon
        </span>
      </span>
    );
  }
  return (
    <span className="relative flex max-w-[82%] flex-col items-center gap-2.5 text-center">
      <span className="relative grid h-16 w-16 place-items-center rounded-full bg-white text-brand-deep shadow-[0_12px_28px_rgba(23,63,112,0.14)] ring-1 ring-black/5">
        <ImageIcon size={26} />
      </span>
      <span className="rounded-full bg-white/90 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#31527f] shadow-sm ring-1 ring-black/5">
        Photo coming soon
      </span>
      <span className="text-[12px] leading-relaxed text-muted">
        {slot.label} — real supplier photos will appear here.
      </span>
    </span>
  );
}

export function ProductGallery({
  name,
  emoji,
  tone,
  tag,
  images,
  imageAltTexts,
  contents,
  category,
}: {
  name: string;
  emoji: string;
  tone: string;
  tag?: string;
  images?: string[];
  imageAltTexts?: string[];
  contents?: string[];
  category?: string;
}) {
  const slots = buildGallerySlots({ name, emoji, images, imageAltTexts, contents });
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const touchX = useRef<number | null>(null);
  const active = clampGalleryIndex(index, slots.length);
  const slot = slots[active];

  const go = (direction: 1 | -1) => {
    setZoomed(false);
    setIndex((i) => nextGalleryIndex(i, slots.length, direction));
  };
  const select = (i: number) => {
    setZoomed(false);
    setIndex(i);
  };

  return (
    <div>
      <div
        className={`card-art group/gallery ${tone} relative aspect-square w-full touch-pan-y select-none overflow-hidden rounded-[22px] border border-brand-line shadow-[0_18px_42px_rgba(20,36,58,0.13)] ring-1 ring-black/5 max-[640px]:aspect-[4/3]`}
        role="group"
        aria-roledescription="carousel"
        aria-label={`${name} gallery, image ${active + 1} of ${slots.length}: ${slot.label}`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
        onClick={() => setZoomed((z) => !z)}
      >
        {tag && <span className="product-tag">{tag}</span>}
        <SlotFace slot={slot} zoomed={zoomed} category={category} />
        {slot.kind === "placeholder" && (
          <span className="pointer-events-none absolute inset-3 rounded-[12px] border-2 border-dashed border-brand/30" aria-hidden="true" />
        )}
        <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-[#31527f] shadow-sm">
          <ZoomIn size={12} /> {zoomed ? "Tap to reset" : "Tap to zoom"}
        </span>
        <span className="absolute bottom-3 left-3 rounded-full bg-[#132b50]/80 px-2.5 py-1 text-[10px] font-bold text-white">
          {active + 1} / {slots.length}
        </span>
        {slots.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-[#263d5c] shadow-[0_2px_10px_rgba(30,54,80,0.18)] transition hover:text-brand active:scale-95"
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="Next image"
              className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-[#263d5c] shadow-[0_2px_10px_rgba(30,54,80,0.18)] transition hover:text-brand active:scale-95"
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail strip — same slots, tap to select. */}
      <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1" role="tablist" aria-label={`${name} images`}>
        {slots.map((s, i) => (
          <button
            key={`${s.kind}-${s.label}-${i}`}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={`Show image ${i + 1}: ${s.label}`}
            onClick={() => select(i)}
            className={`card-art ${tone} relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[12px] border-2 transition active:scale-95 max-[640px]:h-16 max-[640px]:w-16 ${
              i === active ? "border-brand shadow-primary" : "border-brand-line opacity-75 hover:border-[#8ab3f5] hover:opacity-100"
            }`}
          >
            {s.kind === "image" ? (
              <Image src={s.src} alt="" fill sizes="72px" unoptimized={s.src.startsWith("https://")} className="object-cover" />
            ) : s.kind === "art" ? (
              <ProductArt category={category ?? ""} className="absolute inset-0 h-full w-full" />
            ) : (
              <span className="flex flex-col items-center gap-0.5 px-1 text-center text-brand">
                <ImageIcon size={20} />
                <span className="text-[8px] font-bold leading-tight text-[#31527f]">Photo soon</span>
              </span>
            )}
          </button>
        ))}
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-muted" aria-live="polite">
        {slot.kind === "image"
          ? slot.label
          : "Authorized supplier photos are on the way — illustration and labelled slots only until then, never fake product photography."}
      </p>
    </div>
  );
}
