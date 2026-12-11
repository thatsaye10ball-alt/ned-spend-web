// NED SPEND — checkout page (server component).
//
// The live catalog is fetched HERE, on the server, before first render,
// and handed to CheckoutClient as props. Same flicker fix as the
// homepage: prices used to render from the seed catalog, then swap to
// live prices after mount. Now the first render already shows the
// final prices and nothing swaps.
//
// When Supabase is not configured, returns no rows, or errors, the
// seed catalog is used — same fallback as before, decided server-side.
// Payment stays disabled until Stripe is connected: no charge, no
// order, no supplier call.

// The catalog must be fresh on every visit (prices change when
// supplier costs change), not frozen from build time: the Supabase
// fetch is cached by Next.js by default, so force a per-request render.
export const dynamic = "force-dynamic";

import CheckoutClient, { type CheckoutProduct } from "./CheckoutClient";
import { fetchActiveProducts } from "../../lib/supabase";
import { SEED_PRODUCTS } from "../../lib/seed-products";
import { siteMetadata } from "../../lib/site";

export function generateMetadata() {
  return siteMetadata({
    title: "Checkout",
    description: "Review your NED SPEND cart and check out. Payment is verified before any supplier is contacted.",
    path: "/checkout",
    noindex: true,
  });
}

const seedAsCheckout: CheckoutProduct[] = SEED_PRODUCTS.map((p) => ({
  slug: p.slug,
  name: p.name,
  priceCents: Math.round(p.price * 100),
  emoji: p.emoji,
  tone: p.tone,
  category: p.category,
}));

export default async function CheckoutPage() {
  const rows = await fetchActiveProducts();
  const liveCatalog = rows !== null;
  const products: CheckoutProduct[] = rows
    ? rows.map((r) => ({
        slug: r.slug,
        name: r.name,
        priceCents: r.price_cents,
        emoji: "🛍️",
        tone: "blue",
        category: r.categories?.name ?? "Home & Kitchen",
      }))
    : seedAsCheckout;
  return <CheckoutClient initialProducts={products} liveCatalog={liveCatalog} />;
}
