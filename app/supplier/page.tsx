// NED SPEND — supplier dashboard (Milestone 5).
//
// Supplier registration + connection status + catalog management.
// Registration is a DRAFT saved in this browser only (localStorage)
// until a supplier record exists in Supabase — nothing here sends
// anything anywhere, and no credentials are collected on this page.
// Supplier credentials are stored securely server-side only (never in
// the browser) when a real integration is connected. Supplier costs
// never appear on this page — the catalog view shows stock and sync
// status only.

import Link from "next/link";
import { getSessionUser } from "../../lib/supabase-server";
import { getSupplierSummaries } from "../../lib/catalog";
import { PageShell, PageNote } from "../../components/ui/page-shell";
import SupplierDashboard from "./SupplierDashboard";
import { siteMetadata } from "../../lib/site";

export function generateMetadata() {
  return siteMetadata({
    title: "Supplier dashboard",
    description: "Register as a NED SPEND supplier, check connection status, and manage your catalog.",
    path: "/supplier",
    noindex: true,
  });
}

export default async function SupplierPage() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <PageShell backHref="/" eyebrow="NED SPEND · SUPPLIERS" title="Sign in to continue">
        <PageNote>The supplier dashboard is for signed-in suppliers and admins. Supplier stock and sync details are not public.</PageNote>
        <p className="mt-4"><Link href="/auth/sign-in?next=/supplier" className="inline-flex h-11 items-center rounded-md bg-brand px-5 text-sm font-bold text-white no-underline hover:bg-brand-deep">Sign in</Link></p>
      </PageShell>
    );
  }
  const suppliers = getSupplierSummaries();
  return <SupplierDashboard suppliers={suppliers} />;
}
