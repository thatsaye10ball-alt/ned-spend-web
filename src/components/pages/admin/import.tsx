import { useState } from "react";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { adminCjDiscover, adminCjImportPids, adminPrintfulImport, isSignedIn } from "@/lib/backend";

export function AdminImportPage() {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const say = (s: string) => setLog((l) => [...l, s]);
  async function run() {
    if (!isSignedIn()) { say("Sign in admin first at /account"); return; }
    setBusy(true);
    try {
      say("Discovering top-selling CJ US warehouse products...");
      const d = await adminCjDiscover(150);
      say(`Discovered ${d.discovered}, top ${d.products.length} by listing count. Top: ${d.products.slice(0,3).map(p=>`${p.name} (listed ${p.listedNum})`).join(" | ")}`);
      const pids = d.products.map((p) => p.pid).filter(Boolean);
      let written = 0, photos = 0, stocked = 0;
      for (let i = 0; i < pids.length; i += 25) {
        const r = await adminCjImportPids(pids.slice(i, i + 25), false);
        written += r.written;
        photos += r.drafts.filter((x) => x.imageUrls.length > 0).length;
        stocked += r.drafts.filter((x) => x.usStock > 0).length;
        say(`Batch ${i / 25 + 1}: written ${r.written}, photos ${r.drafts.filter(x=>x.imageUrls.length>0).length}/${r.drafts.length}, US stock ${r.drafts.filter(x=>x.usStock>0).length}/${r.drafts.length}`);
      }
      say(`DONE CJ: ${written} draft products written, ${photos} with real photos, ${stocked} with US stock. Not published yet.`);
      const pf = await adminPrintfulImport().catch((e) => ({ error: String(e) }));
      say(`Printful dry-run: ${JSON.stringify(pf).slice(0, 300)}`);
    } catch (e) { say(`ERROR: ${e instanceof Error ? e.message : String(e)}`); }
    setBusy(false);
  }
  return (
    <StoreShell activeTab="account"><Container className="py-8 md:py-10">
      <h1 className="font-heading typography-heading text-4xl md:text-5xl">Import products</h1>
      <p className="mt-2 text-ploy-text-secondary">150 top-selling CJ products, US warehouse, real photos. Draft only — nothing publishes or orders.</p>
      <button onClick={run} disabled={busy} className="mt-6 rounded-full bg-[#1769C2] px-6 py-3 font-bold text-white disabled:opacity-50">
        {busy ? "Importing..." : "Import 150 top-selling"}
      </button>
      <pre className="mt-6 whitespace-pre-wrap rounded-card bg-ploy-neutral-primary-s2 p-6 text-sm">{log.join("\n") || "Ready."}</pre>
    </Container></StoreShell>
  );
}
