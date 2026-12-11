import Link from "next/link";
import { PageShell, PageNote, SeedBanner } from "../../components/ui/page-shell";
import { siteMetadata } from "../../lib/site";

export function generateMetadata() {
  return siteMetadata({ title: "Help & contact", description: "Get help with NED SPEND orders, shipping, returns and your account.", path: "/help" });
}
export default function HelpPage() {
  return (
    <PageShell backHref="/" eyebrow="NED SPEND · HELP" title="Help & contact" titleAsH1>
      <SeedBanner>Checkout is not connected yet, so no order can be placed and there is nothing to track yet. This page becomes the live support route at launch.</SeedBanner>
      <section className="mt-6 max-w-[760px]">
        <h2 className="font-display text-lg font-extrabold text-ink">Contact</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">Email <a className="text-brand" href="mailto:Nedspend689@gmail.com">Nedspend689@gmail.com</a> with your order number (once orders exist) and what happened. Never email card details or passwords.</p>
      </section>
      <section className="mt-6 max-w-[760px]">
        <h2 className="font-display text-lg font-extrabold text-ink">Quick answers</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
          <li><Link className="text-brand" href="/account/orders">Your orders &amp; tracking</Link> — sign in to see orders once checkout opens.</li>
          <li><Link className="text-brand" href="/policies/shipping">Shipping</Link> — supplier-direct delivery and estimates.</li>
          <li><Link className="text-brand" href="/policies/returns">Returns &amp; refunds</Link> — how requests are reviewed.</li>
          <li><Link className="text-brand" href="/wishlist">Saved items</Link> — your wishlist on this device.</li>
        </ul>
      </section>
      <PageNote>Suppliers and sellers: use the <Link href="/supplier" className="text-brand">supplier dashboard</Link> or <Link href="/seller" className="text-brand">seller center</Link> after signing in.</PageNote>
    </PageShell>
  );
}
