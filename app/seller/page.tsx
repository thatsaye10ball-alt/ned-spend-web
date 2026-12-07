// NED SPEND — seller center page (server component, gated).
//
// Gate: any signed-in user may use the seller center (creating a store
// is the first step; the store itself starts as "pending" until an
// admin approves it, per migration 0004). Not signed in -> sign-in
// prompt; the dashboard is never rendered to a visitor.

import Link from "next/link";
import { getSessionUser } from "../../lib/supabase-server";
import { SEED_PRODUCTS } from "../../lib/seed-products";
import SellerDashboard from "./SellerDashboard";

export const metadata = {
  title: "Seller Center — NED SPEND",
  description: "Manage your products and orders as a NED SPEND seller.",
};

function Gate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="admin-wrap">
      <p>
        <Link href="/">← Back to storefront</Link>
      </p>
      <span className="eyebrow blue">NED SPEND · SELLER CENTER</span>
      <h2>{title}</h2>
      {children}
    </main>
  );
}

export default async function SellerPage() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Gate title="Sign in to continue">
        <p className="admin-note">
          The seller center is for signed-in sellers. No seller account
          exists yet — creating one is a setup step for the user (Supabase
          Auth sign-up, then a seller store request).
        </p>
        <p>
          <Link className="primary" href="/auth/sign-in?next=/seller">
            Sign in
          </Link>
        </p>
      </Gate>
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
