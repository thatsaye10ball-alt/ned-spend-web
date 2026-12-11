import Link from "next/link";
import { PageShell, PageNote } from "../components/ui/page-shell";
export default function NotFound() {
  return (
    <PageShell backHref="/" eyebrow="NED SPEND · 404" title="Page not found" titleAsH1>
      <PageNote>That page does not exist — it may have moved, or the product is no longer listed.</PageNote>
      <p className="mt-4 flex flex-wrap gap-2">
        <Link href="/" className="inline-flex h-11 items-center rounded-md bg-brand px-5 text-sm font-bold text-white no-underline hover:bg-brand-deep">Shop the homepage</Link>
        <Link href="/help" className="inline-flex h-11 items-center rounded-md border border-brand-line bg-white px-5 text-sm font-bold text-brand-deep no-underline hover:border-brand">Get help</Link>
      </p>
    </PageShell>
  );
}
