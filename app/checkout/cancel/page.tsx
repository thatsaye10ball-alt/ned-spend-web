import Link from "next/link";
import { PageShell, PageNote } from "../../../components/ui/page-shell";
import { siteMetadata } from "../../../lib/site";

export function generateMetadata() {
  return siteMetadata({
    title: "Checkout cancelled",
    description: "Your NED SPEND checkout was cancelled. No payment was taken and your cart is unchanged.",
    path: "/checkout/cancel",
    noindex: true,
  });
}

export default function CheckoutCancelPage() {
  return (
    <PageShell backHref="/checkout" backLabel="← Back to checkout" eyebrow="NED SPEND · CHECKOUT" title="Checkout cancelled">
      <PageNote>
        No payment was taken, no order was placed, and your cart is
        exactly as you left it. You can return to checkout whenever
        you&apos;re ready, or keep browsing — nothing is reserved and
        no charge is pending.
      </PageNote>
      <p className="mt-4 flex flex-wrap gap-3">
        <Link href="/checkout" className="inline-flex rounded-md bg-brand px-5 py-3 text-sm font-bold text-white no-underline">Return to checkout</Link>
        <Link href="/" className="inline-flex rounded-md border border-brand px-5 py-3 text-sm font-bold text-brand no-underline">Continue shopping</Link>
      </p>
    </PageShell>
  );
}
