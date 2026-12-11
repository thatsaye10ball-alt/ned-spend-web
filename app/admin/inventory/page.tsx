// NED SPEND — admin inventory dashboard (seed data only).
//
// Shows what the inventory_dashboard view in migration 0002 will show once
// a Supabase project is connected: products monitored, low-stock,
// out-of-stock, sync errors, and the best eligible supplier per product
// with the selection engine's reasons.
//
// SECURITY (2026-12-07): /admin/* is now gated server-side — only a
// signed-in user whose profiles.role = 'admin' sees this page. Anyone
// else gets the sign-in prompt or the not-authorized page, and the
// supplier costs below are never rendered for them. The gate is the UI
// layer; RLS (migrations 0001–0004) is the real data enforcement and
// still needs testing with separate customer/seller/admin accounts
// before any real supplier data goes in. Seed costs shown here are
// illustrative research figures, not real supplier contracts.
//
// Everything on this page comes from seed data — stock, delivery and
// reliability figures are illustrative placeholders, NOT live supplier
// data. No live feed or checkout is connected yet.
//
// Styling: Tailwind utilities + shared ui components (PageShell, Card,
// Table). No behaviour changed.

import Link from "next/link";
import {
  LayoutDashboard, Package, Users, ShoppingCart, RotateCcw, BarChart3,
  Settings, Boxes, TriangleAlert, CircleCheck, CreditCard, PlugZap,
} from "lucide-react";
import { getSessionUser } from "../../../lib/supabase-server";
import { SEED_PRODUCTS } from "../../../lib/seed-products";
import { SEED_SUPPLIER_DATA } from "../../../lib/seed-supplier-offers";
import {
  availableStock,
  selectBestSupplier,
} from "../../../lib/supplier-selection";
import { computeAnalytics } from "../../../lib/analytics";
import { Card, CardContent } from "../../../components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../../../components/ui/table";
import {
  PageShell,
  PageNote,
  FlagNote,
} from "../../../components/ui/page-shell";
import { siteMetadata } from "../../../lib/site";

export function generateMetadata() {
  return siteMetadata({
    title: "Inventory control",
    description: "NED SPEND admin inventory dashboard — products monitored, stock, sync status and the best eligible supplier per product.",
    path: "/admin/inventory",
  });
}

function fmtDate(value: string | Date | null): string {
  if (!value) return "never";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function StatCard({ value, label, tone, icon }: { value: number; label: string; tone?: "warn" | "bad"; icon: React.ReactNode }) {
  const color =
    tone === "warn" ? "text-[#b3541e]" : tone === "bad" ? "text-[#b3261e]" : "text-ink";
  const chip =
    tone === "warn" ? "bg-[#fff4e0] text-[#b3541e]" : tone === "bad" ? "bg-[#fdecea] text-[#b3261e]" : "bg-brand-soft text-brand-deep";
  return (
    <Card className="rounded-[10px]">
      <CardContent className="flex items-center gap-3 p-4">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${chip}`}>{icon}</span>
        <span>
          <b className={`block font-display text-[24px] font-extrabold leading-none ${color}`}>{value}</b>
          <span className="mt-1 block text-[11px] text-muted">{label}</span>
        </span>
      </CardContent>
    </Card>
  );
}

const ADMIN_NAV = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Products", icon: Package },
  { label: "Suppliers", icon: Users },
  { label: "Orders", icon: ShoppingCart },
  { label: "Returns & refunds", icon: RotateCcw },
  { label: "Reports", icon: BarChart3 },
  { label: "Settings", icon: Settings },
];

export default async function InventoryAdminPage() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <PageShell backHref="/" eyebrow="NED SPEND · ADMIN" title="Sign in to continue">
        <PageNote>
          The admin inventory page is for admins only. Sign in with an
          admin account to continue.
        </PageNote>
        <p className="mt-4">
          <Link
            href="/auth/sign-in?next=/admin/inventory"
            className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-brand px-5 text-sm font-bold text-white no-underline shadow-primary transition-colors hover:bg-brand-deep"
          >
            Sign in
          </Link>
        </p>
      </PageShell>
    );
  }
  if (user.role !== "admin") {
    return (
      <PageShell backHref="/" eyebrow="NED SPEND · ADMIN" title="Not authorized">
        <PageNote>
          Signed in as {user.email ?? "user"}, role &ldquo;{user.role}
          &rdquo;. This page needs the admin role. Ask an admin to grant
          it, or sign in with an admin account.
        </PageNote>
        <p className="mt-4">
          <Link
            href="/auth/sign-in?next=/admin/inventory"
            className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-brand px-5 text-sm font-bold text-white no-underline shadow-primary transition-colors hover:bg-brand-deep"
          >
            Switch account
          </Link>
        </p>
      </PageShell>
    );
  }

  const rows = SEED_PRODUCTS.map((product) => {
    const supplierData = SEED_SUPPLIER_DATA.find((d) => d.slug === product.slug);
    const offers = supplierData?.offers ?? [];
    const priceCents = Math.round(product.price * 100);
    const selection = selectBestSupplier(priceCents, offers, 1);
    const totalStock = offers.reduce((s, o) => s + o.stockQuantity, 0);
    const totalAvailable = offers.reduce(
      (s, o) => s + availableStock(o),
      0,
    );
    const syncProblems = offers.filter(
      (o) => o.syncStatus === "stale" || o.syncStatus === "error",
    ).length;
    const status =
      totalAvailable <= 0
        ? "out_of_stock"
        : totalAvailable < 10
          ? "low_stock"
          : "in_stock";
    return {
      product,
      supplierData,
      selection,
      offers,
      totalStock,
      totalAvailable,
      syncProblems,
      status,
    };
  });

  const lowStock = rows.filter((r) => r.status === "low_stock").length;
  const outOfStock = rows.filter((r) => r.status === "out_of_stock").length;
  const syncErrors = rows.reduce((s, r) => s + r.syncProblems, 0);

  // Sales & profit — from the analytics engine (lib/analytics.ts), fed
  // only by real orders. There are no orders yet (checkout is not
  // connected), so the report is honestly empty: zeros and no groups,
  // never invented sales. When the first paid order lands, this same
  // card shows revenue, supplier cost, shipping, fees, refunds and
  // gross profit from that order data.
  const sales = computeAnalytics([]);
  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  return (
    <PageShell backHref="/" eyebrow="NED SPEND · ADMIN" title="Inventory control">
      <div className="grid items-start gap-4 lg:grid-cols-[196px_minmax(0,1fr)]">
        {/* Admin sidebar (reference dashboard layout). Sections other
            than Dashboard are not built yet — shown disabled, never
            as working links. */}
        <aside className="overflow-hidden rounded-[10px] border border-brand-line bg-white max-lg:hidden" aria-label="Admin sections">
          <p className="m-0 border-b border-brand-line px-3.5 py-3 text-[11px] font-extrabold uppercase tracking-wide text-muted">Admin</p>
          <ul className="m-0 list-none p-1.5">
            {ADMIN_NAV.map((item) => (
              <li key={item.label}>
                <span className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] ${item.active ? "bg-brand font-bold text-white" : "text-muted"}`} aria-current={item.active ? "page" : undefined} title={item.active ? undefined : "Not built yet"}>
                  <item.icon size={16} /> {item.label}
                  {!item.active && <small className="ml-auto text-[9px] font-bold uppercase tracking-wide text-[#b3bfcf]">Soon</small>}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-brand-line px-3.5 py-3 text-[11px] leading-relaxed text-muted">
            Revenue is never shown as profit — sales, costs and contribution stay separate.
          </div>
        </aside>
        <div className="min-w-0">
      <PageNote>
        Seed data — no live supplier feeds are connected. Stock, delivery and
        reliability figures are illustrative placeholders from Dec 2026
        research, not live inventory. Supplier costs are single-unit
        AliExpress/Alibaba prices before shipping and duty, not verified live
        prices. When Supabase is connected, this page should read the
        inventory_dashboard view from migration 0002 instead.
      </PageNote>
      <FlagNote>
        Signed in as admin ({user.email ?? "admin"}). This page is gated
        to the admin role — visitors and non-admins see a sign-in /
        not-authorized page instead, and the seed costs below are never
        rendered for them.
      </FlagNote>

      <div className="my-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard value={rows.length} label="Products monitored" icon={<Boxes size={20} />} />
        <StatCard value={lowStock} label="Low-stock products" tone={lowStock > 0 ? "warn" : undefined} icon={<TriangleAlert size={20} />} />
        <StatCard value={outOfStock} label="Out of stock" tone={outOfStock > 0 ? "bad" : undefined} icon={<Package size={20} />} />
        <StatCard value={syncErrors} label="Sync errors" tone={syncErrors > 0 ? "warn" : undefined} icon={<PlugZap size={20} />} />
      </div>

      <div className="mb-6 grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-[10px] border border-brand-line bg-white p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="m-0 font-display text-[15px] font-extrabold text-ink">Sales overview</h2>
            <span className="text-[11px] text-muted">Revenue vs contribution, once orders exist</span>
          </div>
          {sales.totals.orders === 0 ? (
            <>
              <svg viewBox="0 0 560 150" className="mt-3 w-full" role="img" aria-label="Sales chart — no orders yet">
                {[30, 65, 100, 135].map((y) => <line key={y} x1="8" y1={y} x2="552" y2={y} stroke="#e7edf5" strokeWidth="1" />)}
                <polyline points="8,135 120,135 232,135 344,135 456,135 552,135" fill="none" stroke="#b9d2f2" strokeWidth="2.5" strokeDasharray="6 5" />
              </svg>
              <p className="m-0 text-[12px] leading-relaxed text-muted">No orders yet — the chart stays flat and empty until a real paid order is recorded. Nothing is estimated or filled in.</p>
            </>
          ) : (
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              {sales.totals.orders} order{sales.totals.orders === 1 ? "" : "s"} · revenue {money(sales.totals.revenueCents)} · supplier cost {money(sales.totals.supplierCostCents)} · shipping {money(sales.totals.shippingCents)} · fees {money(sales.totals.paymentFeeCents)} · refunds {money(sales.totals.refundCents)} · gross profit <strong className="text-ink">{money(sales.totals.grossProfitCents)}</strong> ({sales.totals.marginPercent.toFixed(1)}% margin).
            </p>
          )}
        </section>
        <div className="grid gap-3">
          <section className="rounded-[10px] border border-brand-line bg-white p-4">
            <h2 className="m-0 font-display text-[15px] font-extrabold text-ink">Recent orders</h2>
            <p className="mb-0 mt-2 text-[12px] leading-relaxed text-muted">{sales.totals.orders === 0 ? "No orders yet. Customer orders, supplier orders and tracking will list here." : `${sales.totals.orders} order(s) recorded.`}</p>
          </section>
          <section className="rounded-[10px] border border-brand-line bg-white p-4">
            <h2 className="m-0 font-display text-[15px] font-extrabold text-ink">System overview</h2>
            <ul className="m-0 mt-2 list-none space-y-1.5 p-0 text-[12px] text-muted">
              <li className="flex items-center gap-2"><CircleCheck size={14} className="shrink-0 text-[#1d7a3a]" /> Catalog loaded (seed data)</li>
              <li className="flex items-center gap-2"><CreditCard size={14} className="shrink-0 text-[#b3541e]" /> Payments not connected — checkout disabled</li>
              <li className="flex items-center gap-2"><PlugZap size={14} className="shrink-0 text-[#b3541e]" /> Supplier feeds not connected — stock is seed data</li>
            </ul>
          </section>
        </div>
      </div>

      {rows.map(({ product, supplierData, selection, offers, totalAvailable, syncProblems, status }) => (
        <section key={product.slug} className="mb-6">
          <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">
            {product.name} — {product.category}
          </h3>
          <PageNote>
            ${product.price.toFixed(2)} retail · researched cost $
            {supplierData ? (supplierData.supplierCostCents / 100).toFixed(2) : "?"} · research margin{" "}
            {supplierData ? supplierData.researchMarginPercent : "?"}% before shipping/duty/ads ·{" "}
            {totalAvailable} units available across {offers.length}{" "}
            suppliers · status: <strong>{status.replaceAll("_", " ")}</strong>
            {syncProblems > 0 ? ` · ${syncProblems} sync problem(s)` : ""}
          </PageNote>
          {product.flags?.map((flag) => (
            <FlagNote key={flag}>
              ⚠ {flag}
            </FlagNote>
          ))}
          {selection.selected ? (
            <PageNote>
              Best supplier: <strong>{selection.selected.offer.supplierName}</strong>{" "}
              — total cost ${(selection.selected.totalCostCents / 100).toFixed(2)},{" "}
              margin {selection.selected.marginPercent.toFixed(1)}%, score{" "}
              {selection.selected.score.toFixed(1)}.{" "}
              {selection.backup
                ? `Backup: ${selection.backup.offer.supplierName}.`
                : "No backup supplier."}
            </PageNote>
          ) : (
            <FlagNote>
              ⚠ No eligible supplier — this order would go to the exception
              queue: {selection.exception?.details}
            </FlagNote>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead>Total cost</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Delivery</TableHead>
                <TableHead>Reliability</TableHead>
                <TableHead>Last sync</TableHead>
                <TableHead>Selection</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {selection.ranked.map((r) => (
                <TableRow key={r.offer.id}>
                  <TableCell>{r.offer.supplierName}</TableCell>
                  <TableCell>${(r.totalCostCents / 100).toFixed(2)}</TableCell>
                  <TableCell>
                    {r.availableStock} available ({r.offer.stockQuantity} on hand)
                  </TableCell>
                  <TableCell>
                    {r.offer.deliveryDaysMin ?? "?"}–{r.offer.deliveryDaysMax ?? "?"}{" "}
                    days
                  </TableCell>
                  <TableCell>
                    {r.offer.reliabilityScore} (cancel{" "}
                    {(r.offer.cancellationRate * 100).toFixed(0)}%)
                  </TableCell>
                  <TableCell>
                    {fmtDate(r.offer.lastSyncedAt)} ({r.offer.syncStatus})
                  </TableCell>
                  <TableCell>
                    {r.eligible
                      ? `Eligible — score ${r.score.toFixed(1)}`
                      : `Not eligible: ${r.reasons.join("; ")}`}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ))}
        </div>
      </div>
    </PageShell>
  );
}
