// NED SPEND — product gallery slots (pure functions, no DOM).
//
// A product page gallery is a list of slots. Real authorized-supplier
// photographs come first when a product has them. Until photos are
// supplied, the gallery is the existing seed art (first slot) plus
// clearly-marked placeholder slots — one per bundle content item —
// so shoppers can see exactly where real photos will go. Placeholder
// slots never pretend to show the product: no generated or substitute
// images, ever (see base44-package/BASE44_BRIEF.md hard rules).

export type GallerySlot =
  | { kind: "image"; src: string; label: string }
  | { kind: "art"; emoji: string; label: string }
  | { kind: "placeholder"; label: string };

export interface GalleryInput {
  name: string;
  emoji: string;
  /** Real supplier photo URLs, when supplied. Empty today. */
  images?: string[];
  imageAltTexts?: string[];
  /** Bundle contents — each gets a labelled placeholder slot. */
  contents?: string[];
}

/** Most slots a gallery shows; thumbnails stay scannable on a phone. */
export const MAX_GALLERY_SLOTS = 6;

export function buildGallerySlots(input: GalleryInput): GallerySlot[] {
  const images = (input.images ?? [])
    .map((src, i) => ({ src: src.trim(), alt: input.imageAltTexts?.[i]?.trim() }))
    .filter((image) => image.src !== "");
  if (images.length > 0) {
    return images
      .slice(0, MAX_GALLERY_SLOTS)
      .map((image, i) => ({ kind: "image", src: image.src, label: image.alt || `${input.name} photo ${i + 1}` }));
  }
  const slots: GallerySlot[] = [
    { kind: "art", emoji: input.emoji, label: `${input.name} — product art` },
  ];
  for (const item of input.contents ?? []) {
    if (slots.length >= MAX_GALLERY_SLOTS) break;
    slots.push({ kind: "placeholder", label: item });
  }
  // A product with no contents still gets one honest placeholder so
  // the gallery shape (main tile + thumbnails) is always present.
  if (slots.length === 1) {
    slots.push({ kind: "placeholder", label: input.name });
  }
  return slots;
}

/** Wrap-around gallery navigation (swipe / arrows / keyboard). */
export function nextGalleryIndex(current: number, count: number, direction: 1 | -1): number {
  if (count <= 0) return 0;
  return (((current + direction) % count) + count) % count;
}

/** Keep a selected index inside the slot list after data changes. */
export function clampGalleryIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.min(Math.max(index, 0), count - 1);
}
