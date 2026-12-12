import Link from "next/link";
import { PageShell, PageNote } from "../../../components/ui/page-shell";
import { siteMetadata } from "../../../lib/site";
import ClearCart from "./ClearCart";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return siteMetadata({
    title: "Checkout complete (test mode)",
    description: "NED SPEND test checkout completed. No real payment was taken.",
    path: "/checkout/success",
    noindex: true,
  });
}

export default function CheckoutSuccessPage() {
  return (
    <PageShell backHref="/" backLabel="← Back to storefront" eyebrow="NED SPEND · CHECKOUT" title="Checkout complete — test mode">
      <ClearCart />
      <PageNote>
        Thank you — the test checkout finished successfully. This was a
        test payment only: no real money moved, no order was placed,
        and no supplier was contacted. When live checkout opens, this
        page will confirm your order number, and tracking will appear
        in your account once the supplier ships.
      </PageNote>
      <p className="mt-4 flex flex-wrap gap-3">
        <Link href="/account/orders" className="inline-flex rounded-md bg-brand px-5 py-3 text-sm font-bold text-white no-underline">View your orders</Link>
        <Link href="/" className="inline-flex rounded-md border border-brand px-5 py-3 text-sm font-bold text-brand no-underline">Continue shopping</Link>
      </p>
    </PageShell>
  );
}
