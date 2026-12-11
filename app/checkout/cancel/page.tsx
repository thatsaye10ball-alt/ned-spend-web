import Link from "next/link";
import { PageShell, PageNote } from "../../../components/ui/page-shell";
export default function CheckoutCancelPage() {
  return (
    <PageShell backHref="/checkout" backLabel="← Back to checkout" eyebrow="NED SPEND · CHECKOUT" title="Checkout cancelled">
      <PageNote>No payment was taken and your cart is unchanged.</PageNote>
      <Link href="/checkout" className="mt-4 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-bold text-white no-underline">Return to checkout</Link>
    </PageShell>
  );
}
