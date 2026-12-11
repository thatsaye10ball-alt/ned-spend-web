import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell, PageNote, SeedBanner } from "../../../components/ui/page-shell";
import { POLICIES, getPolicy } from "../../../lib/policies";
import { siteMetadata } from "../../../lib/site";

export const dynamicParams = false;
export function generateStaticParams() { return POLICIES.map((p) => ({ slug: p.slug })); }
export function generateMetadata({ params }: { params: { slug: string } }) {
  const policy = getPolicy(params.slug);
  if (!policy) return siteMetadata({ title: "Policy not found", description: "That policy does not exist on NED SPEND.", path: "/help" });
  return siteMetadata({ title: policy.title, description: `${policy.title} for NED SPEND — Shop More. Spend Less.`, path: `/policies/${policy.slug}` });
}
export default function PolicyPage({ params }: { params: { slug: string } }) {
  const policy = getPolicy(params.slug);
  if (!policy) notFound();
  return (
    <PageShell backHref="/" eyebrow="NED SPEND · POLICIES" title={policy.title} titleAsH1>
      <SeedBanner>{policy.intro}</SeedBanner>
      {policy.sections.map((s) => (
        <section key={s.heading} className="mt-6 max-w-[760px]">
          <h2 className="font-display text-lg font-extrabold text-ink">{s.heading}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
        </section>
      ))}
      <PageNote>Questions? See the <Link href="/help" className="text-brand">Help page</Link>.</PageNote>
      <nav aria-label="Other policies" className="mt-6 flex flex-wrap gap-2">
        {POLICIES.filter((p) => p.slug !== policy.slug).map((p) => (
          <Link key={p.slug} href={`/policies/${p.slug}`} className="rounded-full border border-brand-line bg-white px-3.5 py-1.5 text-xs font-bold text-brand-deep no-underline hover:border-brand">{p.title}</Link>
        ))}
      </nav>
    </PageShell>
  );
}
