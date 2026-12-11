import WishlistClient from "./WishlistClient";
import { fetchActiveProducts } from "../../lib/supabase";
import { mergeLiveCatalog } from "../../lib/live-catalog";
import { siteMetadata } from "../../lib/site";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return siteMetadata({ title: "Saved items", description: "Your saved NED SPEND items.", path: "/wishlist", noindex: true });
}
export default async function WishlistPage() {
  const rows = await fetchActiveProducts();
  return <WishlistClient catalog={mergeLiveCatalog(rows)} />;
}
