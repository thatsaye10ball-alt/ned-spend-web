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

function StatCard({ value, label, tone }: { value: number; label: string; tone?: "warn" | "bad" }) {
  const color =
    tone === "warn" ? "text-[#b3541e]" : tone === "bad" ? "text-[#b3261e]" : "text-[#172b4a]";
  return (
    <Card>
      <CardContent className="p-4">
        <b className={`block font-display text-[26px] font-extrabold ${color}`}>{value}</b>
        <span className="text-[11px] text-muted">{label}</span>
      </CardContent>
    </Card>
  );
}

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

      <div className="my-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard value={rows.length} label="Products monitored" />
        <StatCard value={lowStock} label="Low-stock products" tone={lowStock > 0 ? "warn" : undefined} />
        <StatCard value={outOfStock} label="Out of stock" tone={outOfStock > 0 ? "bad" : undefined} />
        <StatCard value={syncErrors} label="Sync errors" tone={syncErrors > 0 ? "warn" : undefined} />
      </div>

      <section className="mb-6">
        <h2 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Sales &amp; profit</h2>
        {sales.totals.orders === 0 ? (
          <PageNote>
            No orders yet — revenue, supplier cost, shipping, fees, refunds
            and gross profit will show here once orders exist. Nothing is
            estimated or filled in: this card stays empty until a real paid
            order is recorded.
          </PageNote>
        ) : (
          <PageNote>
            {sales.totals.orders} order{sales.totals.orders === 1 ? "" : "s"} · revenue{" "}
            {money(sales.totals.revenueCents)} · supplier cost{" "}
            {money(sales.totals.supplierCostCents)} · shipping{" "}
            {money(sales.totals.shippingCents)} · fees{" "}
            {money(sales.totals.paymentFeeCents)} · refunds{" "}
            {money(sales.totals.refundCents)} · gross profit{" "}
            <strong>{money(sales.totals.grossProfitCents)}</strong> (
            {sales.totals.marginPercent.toFixed(1)}% margin).
          </PageNote>
        )}
      </section>

      {rows.map(({ product, supplierData, selection, offers, totalAvailable, syncProblems, status }) => (
        <section key={product.slug} className="mb-6">
          <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">
            {product.emoji} {product.name} — {product.category}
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
    </PageShell>
  );
}
