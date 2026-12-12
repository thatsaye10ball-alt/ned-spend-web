import Link from "next/link";
import { PageShell, PageNote, SeedBanner } from "../../components/ui/page-shell";
import { siteMetadata } from "../../lib/site";

export function generateMetadata() {
  return siteMetadata({ title: "Help & contact", description: "Get help with NED SPEND orders, shipping, tracking, returns and your account.", path: "/help" });
}
export default function HelpPage() {
  return (
    <PageShell backHref="/" eyebrow="NED SPEND · HELP" title="Help & contact" titleAsH1>
      <SeedBanner>We&apos;re still preparing to launch: checkout isn&apos;t open yet, so no order can be placed and there&apos;s nothing to track for now. This page becomes the live support route at launch.</SeedBanner>
      <section className="mt-6 max-w-[760px]">
        <h2 className="font-display text-lg font-extrabold text-ink">Contact us</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Email <a className="text-brand" href="mailto:Nedspend689@gmail.com">Nedspend689@gmail.com</a> and
          tell us what happened — include your order number once orders are
          live, so we can find your order quickly. For your security,
          never email card details or passwords; we will never ask for them.
        </p>
      </section>
      <section className="mt-6 max-w-[760px]">
        <h2 className="font-display text-lg font-extrabold text-ink">Orders, tracking &amp; returns</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
          <li><Link className="text-brand" href="/account/orders">Your orders &amp; tracking</Link> — sign in to see order status and tracking once checkout opens. Tracking appears after the supplier ships; we never show a tracking number before one exists.</li>
          <li><Link className="text-brand" href="/policies/shipping">Shipping policy</Link> — supplier-direct delivery, estimates, and what happens if an order is delayed.</li>
          <li><Link className="text-brand" href="/policies/returns">Returns &amp; refunds</Link> — how to request a return and how each request is reviewed before any refund is issued.</li>
          <li><Link className="text-brand" href="/wishlist">Saved items</Link> — your wishlist, kept on this device.</li>
        </ul>
      </section>
      <PageNote>Suppliers and sellers: please use the <Link href="/supplier" className="text-brand">supplier dashboard</Link> or <Link href="/seller" className="text-brand">seller center</Link> after signing in.</PageNote>
    </PageShell>
  );
}
