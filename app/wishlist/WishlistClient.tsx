"use client";
// Saved items — reads the shared local wishlist. Products resolve from
// the merged live+seed catalog passed by the server page; unknown
// slugs are named and removable, never silently hidden.
import { useEffect, useState } from "react";
import Link from "next/link";
import { PageShell, PageNote } from "../../components/ui/page-shell";
import { ProductCard, type ProductCardData } from "../../components/product-card";
import type { SeedProduct } from "../../lib/seed-products";
import { getInventoryStatus } from "../../lib/catalog";
import { readCart, writeCart, MAX_CART_QTY } from "../../lib/cart";
import { readWishlist, writeWishlist } from "../../lib/wishlist";

export default function WishlistClient({ catalog }: { catalog: SeedProduct[] }) {
  const [saved, setSaved] = useState<string[] | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => { setSaved(readWishlist()); }, []);
  const products: ProductCardData[] = (saved ?? [])
    .map((slug) => catalog.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({ id: p.slug, name: p.name, category: p.category, price: p.price, compareAtPrice: p.compareAtPrice, emoji: p.emoji, tone: p.tone, tag: p.tag, blurb: p.blurb, imageUrl: p.images?.[0], imageAlt: p.imageAltTexts?.[0] ?? p.name, availableStock: p.availableStock, deliveryDaysMin: p.deliveryDaysMin, deliveryDaysMax: p.deliveryDaysMax, status: getInventoryStatus(p) }));
  const unknown = (saved ?? []).filter((slug) => !catalog.some((p) => p.slug === slug));
  const remove = (slug: string) => { const next = (saved ?? []).filter((s) => s !== slug); writeWishlist(next); setSaved(next); };
  const removeMany = (slugs: string[]) => { const drop = new Set(slugs); const next = (saved ?? []).filter((s) => !drop.has(s)); writeWishlist(next); setSaved(next); };
  return (
    <PageShell backHref="/" eyebrow="NED SPEND · SAVED" title="Saved items" titleAsH1>
      <PageNote>Saved on this device until account wishlist sync exists.</PageNote>
      {notice && <p role="status" className="mt-3 text-sm font-bold text-brand-deep">{notice}</p>}
      {saved === null ? <p className="mt-6 text-sm text-muted">Loading saved items…</p>
      : saved.length === 0 ? (
        <div className="py-11 text-center text-[#7c899c]">
          <p><b>Nothing saved yet.</b></p>
          <p>Tap the heart on any product and it will show up here.</p>
          <Link href="/" className="mt-4 inline-flex h-11 items-center rounded-md bg-brand px-5 text-sm font-bold text-white no-underline hover:bg-brand-deep">Continue shopping</Link>
        </div>
      ) : (<>
        <div className="mt-5 grid grid-cols-4 gap-3 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2">
          {products.map((p) => (
            <ProductCard key={p.id} product={p}
              onAdd={(id) => { const c = readCart(); c[id] = Math.min(MAX_CART_QTY, (c[id] ?? 0) + 1); writeCart(c); setNotice(`Added ${p.name} to your cart.`); }}
              onSave={(id) => { remove(id); setNotice(`Removed ${p.name} from saved items.`); }} />
          ))}
        </div>
        {unknown.length > 0 && <p className="mt-4 text-xs text-muted">{unknown.length} saved item(s) are no longer in the catalog. <button className="font-bold text-brand underline" onClick={() => removeMany(unknown)}>Remove them</button></p>}
      </>)}
    </PageShell>
  );
}
