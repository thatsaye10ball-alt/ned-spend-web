// NED SPEND — supplier dashboard (client component).
//
// What a supplier sees:
//   * Register: name, contact email, integration type (API / CSV feed /
//     manual), website (optional), notes (optional). Validation runs
//     client-side; a valid registration is saved as a local draft with
//     status "pending" — an admin approves it in Supabase before the
//     supplier can sync a catalog. No credentials are asked for here.
//   * Connection status: the seed suppliers, with integration type,
//     status, mapped products, total stock, and worst feed sync state.
//     A supplier with a stale or error feed is flagged "Needs
//     attention" — its stock is not trusted until it syncs cleanly.
//   * Catalog management: per supplier, the products it maps to, with
//     stock and sync state per mapping. No costs, no reliability
//     scores, no margins — stock and sync only.
// Everything on this page is seed data until a real supplier feed is
// connected (npm run import:products -- --file <feed.csv>).
//
// Styling: Tailwind utilities + shared ui components (PageShell, Input,
// Select, Button, Table, SyncBadge). No behaviour changed.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { SupplierSummary } from "../../lib/catalog";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Select } from "../../components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../../components/ui/table";
import { SyncBadge } from "../../components/ui/stock-badge";
import {
  PageShell,
  PageNote,
  FlagNote,
  InfoNote,
  Field,
  FormGrid,
} from "../../components/ui/page-shell";

export interface SupplierRegistration {
  id: string;
  name: string;
  contactEmail: string;
  integrationType: "api" | "csv" | "manual";
  website: string;
  notes: string;
  status: "pending";
  createdAt: string;
}

const REGISTRATIONS_KEY = "ned-spend-supplier-registrations";

function loadRegistrations(): SupplierRegistration[] {
  try {
    const raw = localStorage.getItem(REGISTRATIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SupplierRegistration[]) : [];
  } catch {
    return [];
  }
}

const SYNC_LABEL: Record<string, string> = {
  ok: "Synced",
  stale: "Stale — needs attention",
  error: "Sync error — needs attention",
  never: "Never synced",
};

const INTEGRATION_LABEL: Record<string, string> = {
  api: "API feed",
  csv: "CSV feed",
  manual: "Manual",
};

export default function SupplierDashboard({ suppliers }: { suppliers: SupplierSummary[] }) {
  const [registrations, setRegistrations] = useState<SupplierRegistration[]>([]);
  const [name, setName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [integrationType, setIntegrationType] = useState<"api" | "csv" | "manual">("csv");
  const [website, setWebsite] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setRegistrations(loadRegistrations());
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 3) {
      setError("Supplier name must be at least 3 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setError("Enter a valid contact email address.");
      return;
    }
    if (website.trim() !== "" && !/^https?:\/\//.test(website.trim())) {
      setError("Website must start with http:// or https:// (or leave it blank).");
      return;
    }
    const registration: SupplierRegistration = {
      id: `draft-${Date.now()}`,
      name: name.trim(),
      contactEmail: contactEmail.trim(),
      integrationType,
      website: website.trim(),
      notes: notes.trim(),
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    const next = [registration, ...registrations];
    setRegistrations(next);
    try {
      localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(next));
    } catch {
      // Storage blocked — the draft still shows in this session.
    }
    setName("");
    setContactEmail("");
    setWebsite("");
    setNotes("");
    setNotice(
      "Registration saved as a draft (pending). An admin reviews it before the supplier can sync a catalog — nothing was sent anywhere.",
    );
  };

  return (
    <main>
      <div className="bg-brand-pale py-2 text-center text-xs text-[#31527f]">
        NED SPEND for suppliers <span className="px-2 text-[#9cb5dc]">•</span> Shop More. Spend Less.
      </div>
      <header className="flex h-[86px] items-center gap-6 border-b border-brand-line bg-white px-8 max-[640px]:h-auto max-[640px]:min-h-[72px] max-[640px]:flex-wrap max-[640px]:px-3.5">
        <Link className="flex items-center gap-2 whitespace-nowrap font-display text-[22px] font-extrabold tracking-tight text-[#0b4cb8] no-underline" href="/">
          <Image src="/ned-spend-logo.png" alt="NED SPEND teddy bear logo" width={54} height={54} className="h-[54px] w-[54px] rounded-[13px] object-cover" />
          <span>NED<span className="text-brand">SPEND</span></span>
        </Link>
        <Link className="ml-auto block text-center text-[11px] font-bold text-brand no-underline hover:underline" href="/">← Back to the store</Link>
      </header>
      <PageShell title="Supplier dashboard" titleAsH1>
        <PageNote>
          Suppliers ship directly to customers; NED SPEND owns the storefront, prices and customer
          experience. Register below to start — approval is by an admin, and supplier credentials
          are stored securely server-side only, never in the browser. Seed data: the suppliers
          below are the Dec 2026 research placeholders, not live integrations.
        </PageNote>

        <h2 className="my-4 font-display text-xl font-extrabold text-ink">Register as a supplier</h2>
        <form onSubmit={submit}>
          <FormGrid>
            <Field label="Supplier name">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Acme Home Goods" />
            </Field>
            <Field label="Contact email">
              <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="ops@supplier.com" type="email" />
            </Field>
            <Field label="Integration type">
              <Select value={integrationType} onChange={(e) => setIntegrationType(e.target.value as "api" | "csv" | "manual")}>
                <option value="api">API feed</option>
                <option value="csv">CSV feed</option>
                <option value="manual">Manual (no feed yet)</option>
              </Select>
            </Field>
            <Field label="Website (optional)">
              <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://supplier.com" />
            </Field>
            <Field label="Notes (optional)">
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Product ranges, MOQs, delivery regions…" />
            </Field>
            {error && (
              <div className="sm:col-span-2">
                <FlagNote>{error}</FlagNote>
              </div>
            )}
            {notice && (
              <div className="sm:col-span-2">
                <InfoNote>{notice}</InfoNote>
              </div>
            )}
            <div className="sm:col-span-2">
              <Button type="submit">Submit registration (draft)</Button>
            </div>
          </FormGrid>
        </form>

        {registrations.length > 0 && (
          <>
            <h2 className="my-4 font-display text-xl font-extrabold text-ink">Your registrations (drafts, this browser only)</h2>
            <Table>
              <TableHeader>
                <TableRow><TableHead>Supplier</TableHead><TableHead>Contact</TableHead><TableHead>Integration</TableHead><TableHead>Status</TableHead><TableHead>Submitted</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {registrations.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.name}</TableCell>
                    <TableCell>{r.contactEmail}</TableCell>
                    <TableCell>{INTEGRATION_LABEL[r.integrationType]}</TableCell>
                    <TableCell>Pending review</TableCell>
                    <TableCell>{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}

        <h2 className="my-4 font-display text-xl font-extrabold text-ink">Connection status</h2>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Supplier</TableHead><TableHead>Integration</TableHead><TableHead>Status</TableHead><TableHead>Mapped products</TableHead><TableHead>Total stock</TableHead><TableHead>Feed sync</TableHead><TableHead></TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {suppliers.map((s) => (
              <TableRow key={s.name}>
                <TableCell>{s.name}</TableCell>
                <TableCell>{INTEGRATION_LABEL[s.integrationType]}</TableCell>
                <TableCell>{s.status === "active" ? "Active" : s.status}</TableCell>
                <TableCell>{s.mappings.length}</TableCell>
                <TableCell>{s.totalStock}</TableCell>
                <TableCell>
                  <SyncBadge state={s.worstSync} label={SYNC_LABEL[s.worstSync]} />
                </TableCell>
                <TableCell>
                  <button className="border-0 bg-transparent p-0 text-[11px] font-bold text-brand hover:underline" onClick={() => setExpanded(expanded === s.name ? null : s.name)}>
                    {expanded === s.name ? "Hide catalog ↑" : "View catalog ↓"}
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {expanded && (
          <>
            <h2 className="my-4 font-display text-xl font-extrabold text-ink">Catalog — {expanded}</h2>
            <PageNote>
              Stock and sync status only. Costs, reliability scores and margins are never shown on
              this page. A mapping with a stale or error feed is not trusted for selling until it
              syncs cleanly — the order engine drops those offers.
            </PageNote>
            <Table>
              <TableHeader>
                <TableRow><TableHead>Product</TableHead><TableHead>Stock</TableHead><TableHead>Feed sync</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {suppliers
                  .find((s) => s.name === expanded)
                  ?.mappings.map((m) => (
                    <TableRow key={m.productSlug}>
                      <TableCell>
                        <Link className="text-[#25344c] no-underline hover:text-brand hover:underline" href={`/product/${m.productSlug}`}>
                          {m.productName}
                        </Link>
                      </TableCell>
                      <TableCell>{m.stockQuantity}</TableCell>
                      <TableCell>
                        <SyncBadge state={m.syncState} label={SYNC_LABEL[m.syncState]} />
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </>
        )}

        <h2 className="my-4 font-display text-xl font-extrabold text-ink">Import a product feed</h2>
        <PageNote>
          Supplier-authorized feeds are imported with the importer script — dry-run by default, so
          nothing is written until you add <code>--live</code>. Bad rows are rejected and skipped;
          unknown products are never invented.
        </PageNote>
        <pre className="my-3 overflow-x-auto rounded-lg bg-brand-pale px-3 py-2 text-xs text-muted">
          npm run import:products -- --file scripts/sample-import-feed.csv
        </pre>
        <PageNote>
          Live import needs <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code> in
          the environment. See <code>scripts/import-products.ts</code>.
        </PageNote>
        <p className="mt-4 text-xs">
          <Link href="/seller" className="text-brand no-underline hover:underline">Seller center →</Link> · <Link href="/admin/inventory" className="text-brand no-underline hover:underline">Inventory (admin) →</Link>
        </p>
      </PageShell>
      <footer className="flex items-center justify-between border-t border-brand-line px-8 py-6 text-[10px] text-[#8290a2] max-[640px]:flex-wrap max-[640px]:gap-4 max-[640px]:px-3.5">
        <div className="flex items-center gap-2 text-[#164da9]">
          <Image src="/ned-spend-logo.png" alt="NED SPEND" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" />
          <div><b className="block">NED SPEND</b><small className="mt-0.5 block text-[#8190a4]">Shop More. Spend Less.</small></div>
        </div>
        <p className="m-0">© 2026 NED SPEND. All rights reserved.</p>
        <div className="flex gap-[18px]"><Link href="/" className="text-[#5d6e84] no-underline hover:text-brand">Shop</Link></div>
      </footer>
    </main>
  );
}
