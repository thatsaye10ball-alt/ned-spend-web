// NED SPEND — homepage (server component).
//
// The live catalog is fetched HERE, on the server, before first render,
// and handed to HomeClient as props. This is the flicker fix: the page
// used to render seed products, then swap the whole list in after mount
// when the client fetch resolved — prices, stock badges, sort order and
// the seed/live note all visibly changed. Now the first HTML already
// contains the final products and nothing swaps after mount.
//
// When Supabase is not configured, returns no rows, or errors, the
// seed catalog is used — same fallback as before, decided server-side.
// The page is dynamic (uncached Supabase fetch) so every visit gets
// current prices and stock. No design change: HomeClient renders
// exactly what this page used to render.

// The catalog must be fresh on every visit (prices and stock change
// when suppliers sync), not frozen from build time: the Supabase
// fetch is cached by Next.js by default, so force a per-request render.
export const dynamic = "force-dynamic";

import HomeClient from "./HomeClient";
import { fetchActiveProductsWithStock } from "../lib/supabase";
import {
  mapLiveRowToProduct,
  seedProducts,
} from "../lib/storefront-products";
import { SITE_DESCRIPTION, siteMetadata } from "../lib/site";

export function generateMetadata() {
  return siteMetadata({
    title: { absolute: "NED SPEND | Shop More. Spend Less." },
    description: SITE_DESCRIPTION,
    path: "/",
  });
}

export default async function HomePage() {
  const rows = await fetchActiveProductsWithStock();
  const liveCatalog = rows !== null;
  const products = rows ? rows.map(mapLiveRowToProduct) : seedProducts;
  return <HomeClient initialProducts={products} liveCatalog={liveCatalog} />;
}
