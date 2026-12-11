import Link from "next/link";
import { PageShell, PageNote } from "../../../components/ui/page-shell";
import ClearCart from "./ClearCart";
export const dynamic = "force-dynamic";
export default function CheckoutSuccessPage({ searchParams }: { searchParams: { session_id?: string } }) {
  return (
    <PageShell backHref="/" backLabel="← Back to storefront" eyebrow="NED SPEND · CHECKOUT" title="Payment received — test mode">
      <ClearCart />
      <PageNote>
        Stripe test checkout completed{searchParams.session_id ? ` (session ${searchParams.session_id})` : ""}.
        This is a test payment — no real money moved, no supplier order was placed.
        Final confirmation comes from the Stripe webhook, not this page.
      </PageNote>
      <Link href="/account/orders" className="mt-4 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-bold text-white no-underline">View orders</Link>
    </PageShell>
  );
}
