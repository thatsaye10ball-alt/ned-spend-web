// NED SPEND — seller center page (server component, gated).
//
// Gate: any signed-in user may use the seller center (creating a store
// is the first step; the store itself starts as "pending" until an
// admin approves it, per migration 0004). Not signed in -> sign-in
// prompt; the dashboard is never rendered to a visitor.
//
// Styling: Tailwind utilities + shared page shell.

import Link from "next/link";
import { getSessionUser } from "../../lib/supabase-server";
import { SEED_PRODUCTS } from "../../lib/seed-products";
import SellerDashboard from "./SellerDashboard";
import { PageShell, PageNote } from "../../components/ui/page-shell";
import { siteMetadata } from "../../lib/site";

export function generateMetadata() {
  return siteMetadata({
    title: "Seller Center",
    description: "Manage your products and orders as a NED SPEND seller.",
    path: "/seller",
    noindex: true,
  });
}

export default async function SellerPage() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <PageShell backHref="/" eyebrow="NED SPEND · SELLER CENTER" title="Sign in to continue">
        <PageNote>
          The seller center is for signed-in sellers. No seller account
          exists yet — creating one is a setup step for the user (Supabase
          Auth sign-up, then a seller store request).
        </PageNote>
        <p className="mt-4">
          <Link
            href="/auth/sign-in?next=/seller"
            className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-brand px-5 text-sm font-bold text-white no-underline shadow-primary transition-colors hover:bg-brand-deep"
          >
            Sign in
          </Link>
        </p>
      </PageShell>
    );
  }
  return (
    <SellerDashboard
      userEmail={user.email}
      seedProducts={SEED_PRODUCTS.map((p) => ({
        slug: p.slug,
        name: p.name,
        category: p.category,
        price: p.price,
        availableStock: p.availableStock,
      }))}
    />
  );
}
