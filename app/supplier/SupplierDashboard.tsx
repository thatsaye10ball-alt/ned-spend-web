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

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { SupplierSummary } from "../../lib/catalog";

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
      <div className="topline">NED SPEND for suppliers <span>•</span> Shop More. Spend Less.</div>
      <header className="header">
        <Link className="brand" href="/">
          <Image src="/ned-spend-logo.png" alt="NED SPEND teddy bear logo" width={54} height={54} />
          <span>NED<span className="brand-spend">SPEND</span></span>
        </Link>
        <Link className="details-link" href="/">← Back to the store</Link>
      </header>
      <div className="admin-wrap">
        <h1>Supplier dashboard</h1>
        <p className="admin-note">
          Suppliers ship directly to customers; NED SPEND owns the storefront, prices and customer
          experience. Register below to start — approval is by an admin, and supplier credentials
          are stored securely server-side only, never in the browser. Seed data: the suppliers
          below are the Dec 2026 research placeholders, not live integrations.
        </p>

        <h2>Register as a supplier</h2>
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field">
            Supplier name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Acme Home Goods" />
          </label>
          <label className="form-field">
            Contact email
            <input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="ops@supplier.com" type="email" />
          </label>
          <label className="form-field">
            Integration type
            <select value={integrationType} onChange={(e) => setIntegrationType(e.target.value as "api" | "csv" | "manual")}>
              <option value="api">API feed</option>
              <option value="csv">CSV feed</option>
              <option value="manual">Manual (no feed yet)</option>
            </select>
          </label>
          <label className="form-field">
            Website (optional)
            <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://supplier.com" />
          </label>
          <label className="form-field">
            Notes (optional)
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Product ranges, MOQs, delivery regions…" />
          </label>
          {error && <p className="admin-flag">{error}</p>}
          {notice && <p className="section-note">{notice}</p>}
          <button className="primary" type="submit">Submit registration (draft)</button>
        </form>

        {registrations.length > 0 && (
          <>
            <h2>Your registrations (drafts, this browser only)</h2>
            <table className="admin-table">
              <thead>
                <tr><th>Supplier</th><th>Contact</th><th>Integration</th><th>Status</th><th>Submitted</th></tr>
              </thead>
              <tbody>
                {registrations.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.contactEmail}</td>
                    <td>{r.integrationType === "api" ? "API feed" : r.integrationType === "csv" ? "CSV feed" : "Manual"}</td>
                    <td>Pending review</td>
                    <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <h2>Connection status</h2>
        <table className="admin-table">
          <thead>
            <tr><th>Supplier</th><th>Integration</th><th>Status</th><th>Mapped products</th><th>Total stock</th><th>Feed sync</th><th></th></tr>
          </thead>
          <tbody>
            {suppliers.map((s) => (
              <tr key={s.name}>
                <td>{s.name}</td>
                <td>{s.integrationType === "api" ? "API feed" : s.integrationType === "csv" ? "CSV feed" : "Manual"}</td>
                <td>{s.status === "active" ? "Active" : s.status}</td>
                <td>{s.mappings.length}</td>
                <td>{s.totalStock}</td>
                <td>
                  <span className={`stock-badge stock-badge--${s.worstSync === "ok" ? "available" : "checking"}`}>
                    {SYNC_LABEL[s.worstSync]}
                  </span>
                </td>
                <td>
                  <button className="details-link" onClick={() => setExpanded(expanded === s.name ? null : s.name)}>
                    {expanded === s.name ? "Hide catalog ↑" : "View catalog ↓"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {expanded && (
          <>
            <h2>Catalog — {expanded}</h2>
            <p className="admin-note">
              Stock and sync status only. Costs, reliability scores and margins are never shown on
              this page. A mapping with a stale or error feed is not trusted for selling until it
              syncs cleanly — the order engine drops those offers.
            </p>
            <table className="admin-table">
              <thead>
                <tr><th>Product</th><th>Stock</th><th>Feed sync</th></tr>
              </thead>
              <tbody>
                {suppliers
                  .find((s) => s.name === expanded)
                  ?.mappings.map((m) => (
                    <tr key={m.productSlug}>
                      <td>
                        <Link className="product-link" href={`/product/${m.productSlug}`}>
                          {m.productName}
                        </Link>
                      </td>
                      <td>{m.stockQuantity}</td>
                      <td>
                        <span className={`stock-badge stock-badge--${m.syncState === "ok" ? "available" : "checking"}`}>
                          {SYNC_LABEL[m.syncState]}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </>
        )}

        <h2>Import a product feed</h2>
        <p className="admin-note">
          Supplier-authorized feeds are imported with the importer script — dry-run by default, so
          nothing is written until you add <code>--live</code>. Bad rows are rejected and skipped;
          unknown products are never invented.
        </p>
        <pre className="admin-note">
          npm run import:products -- --file scripts/sample-import-feed.csv
        </pre>
        <p className="admin-note">
          Live import needs <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code> in
          the environment. See <code>scripts/import-products.ts</code>.
        </p>
        <p>
          <Link href="/seller">Seller center →</Link> · <Link href="/admin/inventory">Inventory (admin) →</Link>
        </p>
      </div>
      <footer>
        <div className="footer-brand">
          <Image src="/ned-spend-logo.png" alt="NED SPEND" width={40} height={40} />
          <div><b>NED SPEND</b><small>Shop More. Spend Less.</small></div>
        </div>
        <p>© 2026 NED SPEND. All rights reserved.</p>
        <div className="footer-links"><Link href="/">Shop</Link></div>
      </footer>
    </main>
  );
}
