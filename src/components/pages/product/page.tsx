import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Heart, Minus, PackageSearch, Plus, RotateCcw, ShieldCheck } from "lucide-react";
import { formatPrice, getDepartment, getSeller, getProduct, products, relatedProducts, savings } from "@/lib/catalog";
import { addToCart, useShopHydrated, useShopStore } from "@/lib/store/shop-store";
import { Button, ButtonLink } from "@/components/ui/button";
import { checkoutWithCart } from "@/lib/backend";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { DemoTag } from "@/components/commerce/demo-tag";
import { ProductRail } from "@/components/commerce/product-rail";
import { RecentlyViewed } from "@/components/commerce/recently-viewed";
import { cn } from "@/lib/utils";

/**
 * @ployComponent
 * @ployComponentId product-page
 * @ployComponentType page
 * @ployComponentDescription Product detail at /p/{slug}: breadcrumb, large image with pointer zoom, seller link, price and genuine savings, "what's in the box", quantity stepper, add to cart and save, availability and shipping notes, product details, seller card, related products and recently viewed. Records the view in browser history. No ratings, reviews, stock counts or delivery promises.
 * @ployComponentTags page product commerce
 * @ployComponentStatus stable
 */
export function ProductPage({ slug }: { slug: string }) {
  const product = getProduct(slug) ?? products[0];
  const seller = getSeller(product.sellerSlug);
  const department = getDepartment(product.department);
  const saving = savings(product);
  const [quantity, setQuantity] = useState(1);
  const hydrated = useShopHydrated();
  const saved = useShopStore((state) => state.saved.includes(product.slug));
  const toggleSaved = useShopStore((state) => state.toggleSaved);
  const markViewed = useShopStore((state) => state.markViewed);

  useEffect(() => {
    if (hydrated) markViewed(product.slug);
  }, [hydrated, markViewed, product.slug]);

  // Pointer zoom: a closer look at the packshot, same on hover and touch.
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box) return;
    setZoom({ x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 });
  };

  return (
    <StoreShell activeDepartment={product.department}>
      <Container className="product-page py-8 md:py-10">
        <Breadcrumbs
          items={[
            { label: department?.name ?? "Shop", href: `/c/${product.department}` },
            { label: product.subcategory, href: `/c/${product.department}?sub=${encodeURIComponent(product.subcategory)}` },
            { label: product.name },
          ]}
        />

        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div
              ref={frame}
              onPointerMove={onPointerMove}
              onPointerLeave={() => setZoom(null)}
              className="product-page__image relative aspect-square cursor-zoom-in overflow-hidden rounded-card bg-ploy-neutral-primary-s3"
            >
              <img
                src={product.image}
                alt={product.imageAlt ?? product.name}
                className="size-full object-cover transition-transform duration-300 ease-out"
                style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              />
              <div className="absolute top-4 left-4 flex gap-2">
                {saving ? (
                  <span className="rounded-button bg-ploy-accent-secondary px-3 py-1 text-sm font-bold text-ploy-text-on-accent-secondary">
                    -{saving.percent}%
                  </span>
                ) : null}
                <DemoTag label={product.draftCandidate ? "Draft · Photo pending" : "Illustration"} />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6 lg:col-span-5">
            <div>
              {seller ? (
                <a href={`/sellers/${seller.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ploy-accent-primary hover:underline">
                  {seller.name}
                  {seller.firstParty ? <BadgeCheck className="size-4" aria-label="Run by NED SPEND" /> : null}
                </a>
              ) : null}
              <h1 className="mt-2 font-heading typography-heading text-3xl md:text-5xl">{product.name}</h1>
              <p className="mt-3 text-lg text-ploy-text-secondary">{product.blurb}</p>
            </div>

            <div className="rounded-card bg-ploy-neutral-primary-s2 p-5">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className={cn("font-heading text-5xl font-bold", saving ? "text-ploy-accent-secondary" : "text-ploy-text-primary")}>
                  {formatPrice(product.price)}
                </span>
                {product.compareAt && saving ? (
                  <span className="text-lg text-ploy-text-secondary">
                    Compare at <s>{formatPrice(product.compareAt)}</s>
                  </span>
                ) : null}
              </div>
              {saving ? (
                <p className="mt-1 text-sm font-bold text-ploy-accent-tertiary">
                  You save {formatPrice(saving.amount)} ({saving.percent}%)
                </p>
              ) : null}

              <div className="mt-5 flex items-center gap-2 md:gap-3">
                <div className="flex h-11 items-center rounded-button md:h-13 border border-ploy-input-border bg-ploy-neutral-primary-s0">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    className="grid size-10 place-items-center rounded-full hover:bg-ploy-neutral-primary-s3 md:size-13"
                  >
                    <Minus className="size-4" />
                  </button>
                  <span className="w-8 text-center text-lg font-bold" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((value) => Math.min(10, value + 1))}
                    className="grid size-10 place-items-center rounded-full hover:bg-ploy-neutral-primary-s3 md:size-13"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
                <Button size="lg" className="flex-1" onClick={() => addToCart(product.slug, quantity)}>
                  Add to cart
                </Button>
                <ButtonLink size="lg" variant="secondary" className="flex-1" href={checkoutWithCart([{ slug: product.slug, quantity }])}>
                  Buy now
                </ButtonLink>
                <Button
                  variant="secondary"
                  size="icon"
                  className="size-13"
                  aria-pressed={saved}
                  aria-label={saved ? "Remove from saved" : "Save for later"}
                  onClick={() => toggleSaved(product.slug)}
                >
                  <Heart className={cn(saved && "fill-ploy-accent-secondary text-ploy-accent-secondary")} />
                </Button>
              </div>

              <ul className="mt-5 flex flex-col gap-3 text-sm">
                <li className="flex gap-3">
                  <PackageSearch className="mt-0.5 size-5 shrink-0 text-ploy-accent-primary" aria-hidden="true" />
                  <span>
                    <span className="font-bold">Availability checking.</span> We confirm stock with the supplier before any order is taken.
                  </span>
                </li>
                <li className="flex gap-3">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-ploy-accent-primary" aria-hidden="true" />
                  <span>
                    <span className="font-bold">Secure checkout on the NED SPEND backend.</span> Stripe test mode for now — nothing is charged live until test orders pass and stock is confirmed.
                  </span>
                </li>
                <li className="flex gap-3">
                  <RotateCcw className="mt-0.5 size-5 shrink-0 text-ploy-accent-primary" aria-hidden="true" />
                  <span>
                    <span className="font-bold">Fair returns.</span>{" "}
                    <a href="/support#returns" className="text-ploy-accent-primary hover:underline">
                      How returns work
                    </a>
                  </span>
                </li>
              </ul>
            </div>

            {product.includes?.length ? (
              <section>
                <h2 className="text-lg font-bold">What's in the kit</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {product.includes.map((item) => (
                    <li key={item} className="rounded-xl bg-ploy-neutral-primary-s2 px-4 py-3 text-sm font-semibold">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section>
              <h2 className="text-lg font-bold">Product details</h2>
              <dl className="mt-3 divide-y divide-ploy-border-primary text-sm">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-ploy-text-secondary">Department</dt>
                  <dd className="font-semibold">{department?.name}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-ploy-text-secondary">Category</dt>
                  <dd className="font-semibold">{product.subcategory}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-ploy-text-secondary">Item number</dt>
                  <dd className="font-semibold">{product.id}</dd>
                </div>
              </dl>
              <ul className="mt-4 flex list-disc flex-col gap-1.5 pl-5 text-base text-ploy-text-secondary">
                {product.details.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>

            {seller ? (
              <a
                href={`/sellers/${seller.slug}`}
                className="group flex items-center gap-4 rounded-card border border-ploy-border-primary p-4 hover:border-ploy-accent-primary"
              >
                <img src={seller.cover} alt="" className="size-16 rounded-full object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-ploy-text-secondary">Sold by</span>
                  <span className="block font-bold group-hover:text-ploy-accent-primary">{seller.name}</span>
                  <span className="block truncate text-sm text-ploy-text-secondary">{seller.tagline}</span>
                </span>
                <span className="text-sm font-semibold text-ploy-accent-primary">Visit store</span>
              </a>
            ) : null}
          </div>
        </div>

        <ProductRail className="mt-16" title="You might also like" products={relatedProducts(product)} />
        <RecentlyViewed className="mt-16" exclude={product.slug} />
      </Container>
    </StoreShell>
  );
}
