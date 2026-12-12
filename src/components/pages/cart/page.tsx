import { Lock, Minus, Plus, Trash2 } from "lucide-react";
import { formatPrice, getProduct, getSeller, savings, tagged, type Product } from "@/lib/catalog";
import { useShopHydrated, useShopStore } from "@/lib/store/shop-store";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { ProductGrid } from "@/components/commerce/product-grid";
import { checkoutWithCart } from "@/lib/backend";
import { ProductRail } from "@/components/commerce/product-rail";

interface Line {
  product: Product;
  quantity: number;
}

/**
 * @ployComponent
 * @ployComponentId cart-page
 * @ployComponentType page
 * @ployComponentDescription Cart at /cart: lines grouped by seller with quantity steppers and remove, an order summary (subtotal, compare-at savings, shipping and tax "calculated at checkout"), a disabled checkout button explaining checkout stays off until Stripe test orders pass, saved items and a suggestions rail. Cart lives in browser storage.
 * @ployComponentTags page cart commerce
 * @ployComponentStatus stable
 */
export function CartPage() {
  const hydrated = useShopHydrated();
  const cart = useShopStore((state) => state.cart);
  const saved = useShopStore((state) => state.saved);
  const setQuantity = useShopStore((state) => state.setQuantity);
  const remove = useShopStore((state) => state.remove);
  const toggleSaved = useShopStore((state) => state.toggleSaved);

  const lines: Line[] = cart
    .map((line) => ({ product: getProduct(line.slug), quantity: line.quantity }))
    .filter((line): line is Line => Boolean(line.product));
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const saved$ = lines.reduce((sum, line) => sum + (savings(line.product)?.amount ?? 0) * line.quantity, 0);

  const bySeller = lines.reduce<Record<string, Line[]>>((groups, line) => {
    (groups[line.product.sellerSlug] ??= []).push(line);
    return groups;
  }, {});

  const savedProducts = saved.map((slug) => getProduct(slug)).filter((product): product is Product => Boolean(product));

  return (
    <StoreShell activeTab="cart">
      <Container className="cart-page py-8 md:py-10">
        <Breadcrumbs items={[{ label: "Cart" }]} />
        <h1 className="mt-5 mb-8 font-heading typography-heading text-4xl md:text-5xl">
          Your cart{hydrated && itemCount ? ` (${itemCount})` : ""}
        </h1>

        {!hydrated ? (
          <div className="h-64 rounded-card bg-ploy-neutral-primary-s2" aria-busy="true" />
        ) : lines.length === 0 ? (
          <div className="rounded-card bg-ploy-neutral-primary-s2 p-8 text-center md:p-14">
            <p className="font-heading typography-heading text-3xl">Your cart is empty</p>
            <p className="mx-auto mt-2 max-w-md text-ploy-text-secondary">Find something you like and add it here. Your cart is kept in this browser.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/deals" size="lg">
                Shop today's deals
              </ButtonLink>
              <ButtonLink href="/departments" variant="secondary" size="lg">
                Browse departments
              </ButtonLink>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-8">
              {Object.entries(bySeller).map(([sellerSlug, sellerLines]) => {
                const seller = getSeller(sellerSlug);
                return (
                  <section key={sellerSlug} className="rounded-card border border-ploy-border-primary">
                    <header className="flex items-center justify-between gap-3 border-b border-ploy-border-primary px-5 py-3">
                      <p className="text-sm">
                        Sold by{" "}
                        <a href={`/sellers/${sellerSlug}`} className="font-bold text-ploy-accent-primary hover:underline">
                          {seller?.name ?? sellerSlug}
                        </a>
                      </p>
                      <span className="text-xs text-ploy-text-secondary">Ships separately</span>
                    </header>
                    <ul className="divide-y divide-ploy-border-primary">
                      {sellerLines.map(({ product, quantity }) => (
                        <li key={product.slug} className="flex gap-4 p-4 md:p-5">
                          <a href={`/p/${product.slug}`} className="block size-24 shrink-0 overflow-hidden rounded-xl bg-ploy-neutral-primary-s3 md:size-32">
                            <img src={product.image} alt={product.name} className="size-full object-cover" />
                          </a>
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <div className="flex justify-between gap-3">
                              <a href={`/p/${product.slug}`} className="font-bold hover:underline">
                                {product.name}
                              </a>
                              <span className="shrink-0 text-lg font-bold">{formatPrice(product.price * quantity)}</span>
                            </div>
                            <p className="text-sm text-ploy-text-secondary">
                              {formatPrice(product.price)} each · Availability checking
                            </p>
                            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                              <div className="flex h-9 items-center rounded-button border border-ploy-input-border">
                                <button
                                  type="button"
                                  aria-label="Decrease quantity"
                                  onClick={() => (quantity > 1 ? setQuantity(product.slug, quantity - 1) : remove(product.slug))}
                                  className="grid size-9 place-items-center rounded-full hover:bg-ploy-neutral-primary-s3"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                                <span className="w-7 text-center text-sm font-bold">{quantity}</span>
                                <button
                                  type="button"
                                  aria-label="Increase quantity"
                                  onClick={() => setQuantity(product.slug, Math.min(10, quantity + 1))}
                                  className="grid size-9 place-items-center rounded-full hover:bg-ploy-neutral-primary-s3"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>
                              <Button variant="ghost" size="sm" onClick={() => toggleSaved(product.slug)}>
                                {saved.includes(product.slug) ? "Saved" : "Save for later"}
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => remove(product.slug)}>
                                <Trash2 />
                                Remove
                              </Button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>

            <aside className="lg:col-span-4">
              <div className="sticky top-36 rounded-card bg-ploy-neutral-primary-s2 p-6">
                <h2 className="font-heading typography-heading text-2xl">Order summary</h2>
                <dl className="mt-5 flex flex-col gap-3 text-base">
                  <div className="flex justify-between">
                    <dt>Items ({itemCount})</dt>
                    <dd className="font-semibold">{formatPrice(subtotal)}</dd>
                  </div>
                  {saved$ > 0 ? (
                    <div className="flex justify-between text-ploy-accent-tertiary">
                      <dt>Savings vs compare-at</dt>
                      <dd className="font-semibold">{formatPrice(saved$)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-ploy-text-secondary">
                    <dt>Shipping</dt>
                    <dd>At checkout</dd>
                  </div>
                  <div className="flex justify-between text-ploy-text-secondary">
                    <dt>Tax</dt>
                    <dd>At checkout</dd>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-ploy-border-primary pt-4 text-xl font-bold">
                    <dt>Subtotal</dt>
                    <dd>{formatPrice(subtotal)}</dd>
                  </div>
                </dl>
                <ButtonLink href={checkoutWithCart(lines.map(({ product, quantity }) => ({ slug: product.slug, quantity })))} block size="lg" className="mt-6">
                  <Lock />
                  Secure checkout
                </ButtonLink>
                <p className="mt-3 text-sm text-ploy-text-secondary">
                  Your cart carries over to secure checkout on the NED SPEND backend (Stripe test mode). Nothing is charged live until test orders pass and stock is confirmed.
                </p>
              </div>
            </aside>
          </div>
        )}

        {hydrated && savedProducts.length ? (
          <section className="mt-16">
            <h2 className="mb-6 font-heading typography-heading text-3xl">Saved for later</h2>
            <ProductGrid products={savedProducts} columns={5} />
          </section>
        ) : null}

        <ProductRail className="mt-16" title="Picks to add" note="Trending around the store." products={tagged("trending")} />
      </Container>
    </StoreShell>
  );
}
