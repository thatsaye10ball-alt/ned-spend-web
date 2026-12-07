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

import Link from "next/link";
import { getSessionUser } from "../../../lib/supabase-server";
import { SEED_PRODUCTS } from "../../../lib/seed-products";
import { SEED_SUPPLIER_DATA } from "../../../lib/seed-supplier-offers";
import {
  availableStock,
  selectBestSupplier,
} from "../../../lib/supplier-selection";

export const metadata = {
  title: "Inventory — NED SPEND Admin",
  description: "Seed-data inventory dashboard for NED SPEND.",
};

function fmtDate(value: string | Date | null): string {
  if (!value) return "never";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function InventoryAdminPage() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <main className="admin-wrap">
        <p>
          <Link href="/">← Back to storefront</Link>
        </p>
        <span className="eyebrow blue">NED SPEND · ADMIN</span>
        <h2>Sign in to continue</h2>
        <p className="admin-note">
          The admin inventory page is for admins only. Sign in with an
          admin account to continue.
        </p>
        <p>
          <Link className="primary" href="/auth/sign-in?next=/admin/inventory">
            Sign in
          </Link>
        </p>
      </main>
    );
  }
  if (user.role !== "admin") {
    return (
      <main className="admin-wrap">
        <p>
          <Link href="/">← Back to storefront</Link>
        </p>
        <span className="eyebrow blue">NED SPEND · ADMIN</span>
        <h2>Not authorized</h2>
        <p className="admin-note">
          Signed in as {user.email ?? "user"}, role &ldquo;{user.role}
          &rdquo;. This page needs the admin role. Ask an admin to grant
          it, or sign in with an admin account.
        </p>
        <p>
          <Link className="primary" href="/auth/sign-in?next=/admin/inventory">
            Switch account
          </Link>
        </p>
      </main>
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

  return (
    <main className="admin-wrap">
      <p>
        <Link href="/">← Back to storefront</Link>
      </p>
      <span className="eyebrow blue">NED SPEND · ADMIN</span>
      <h2>Inventory control</h2>
      <p className="admin-note">
        Seed data — no live supplier feeds are connected. Stock, delivery and
        reliability figures are illustrative placeholders from Dec 2026
        research, not live inventory. Supplier costs are single-unit
        AliExpress/Alibaba prices before shipping and duty, not verified live
        prices. When Supabase is connected, this page should read the
        inventory_dashboard view from migration 0002 instead.
      </p>
      <p className="admin-flag">
        Signed in as admin ({user.email ?? "admin"}). This page is gated
        to the admin role — visitors and non-admins see a sign-in /
        not-authorized page instead, and the seed costs below are never
        rendered for them.
      </p>

      <div className="admin-cards">
        <div className="admin-card">
          <b>{rows.length}</b>
          <span>Products monitored</span>
        </div>
        <div className={`admin-card${lowStock > 0 ? " warn" : ""}`}>
          <b>{lowStock}</b>
          <span>Low-stock products</span>
        </div>
        <div className={`admin-card${outOfStock > 0 ? " bad" : ""}`}>
          <b>{outOfStock}</b>
          <span>Out of stock</span>
        </div>
        <div className={`admin-card${syncErrors > 0 ? " warn" : ""}`}>
          <b>{syncErrors}</b>
          <span>Sync errors</span>
        </div>
      </div>

      {rows.map(({ product, supplierData, selection, offers, totalAvailable, syncProblems, status }) => (
        <section key={product.slug}>
          <h3>
            {product.emoji} {product.name} — {product.category}
          </h3>
          <p className="admin-note">
            ${product.price.toFixed(2)} retail · researched cost $
            {supplierData ? (supplierData.supplierCostCents / 100).toFixed(2) : "?"} · research margin{" "}
            {supplierData ? supplierData.researchMarginPercent : "?"}% before shipping/duty/ads ·{" "}
            {totalAvailable} units available across {offers.length}{" "}
            suppliers · status: <strong>{status.replaceAll("_", " ")}</strong>
            {syncProblems > 0 ? ` · ${syncProblems} sync problem(s)` : ""}
          </p>
          {product.flags?.map((flag) => (
            <p key={flag} className="admin-flag">
              ⚠ {flag}
            </p>
          ))}
          {selection.selected ? (
            <p className="admin-note">
              Best supplier: <strong>{selection.selected.offer.supplierName}</strong>{" "}
              — total cost ${(selection.selected.totalCostCents / 100).toFixed(2)},{" "}
              margin {selection.selected.marginPercent.toFixed(1)}%, score{" "}
              {selection.selected.score.toFixed(1)}.{" "}
              {selection.backup
                ? `Backup: ${selection.backup.offer.supplierName}.`
                : "No backup supplier."}
            </p>
          ) : (
            <p className="admin-flag">
              ⚠ No eligible supplier — this order would go to the exception
              queue: {selection.exception?.details}
            </p>
          )}
          <table className="admin-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Total cost</th>
                <th>Stock</th>
                <th>Delivery</th>
                <th>Reliability</th>
                <th>Last sync</th>
                <th>Selection</th>
              </tr>
            </thead>
            <tbody>
              {selection.ranked.map((r) => (
                <tr key={r.offer.id}>
                  <td>{r.offer.supplierName}</td>
                  <td>${(r.totalCostCents / 100).toFixed(2)}</td>
                  <td>
                    {r.availableStock} available ({r.offer.stockQuantity} on hand)
                  </td>
                  <td>
                    {r.offer.deliveryDaysMin ?? "?"}–{r.offer.deliveryDaysMax ?? "?"}{" "}
                    days
                  </td>
                  <td>
                    {r.offer.reliabilityScore} (cancel{" "}
                    {(r.offer.cancellationRate * 100).toFixed(0)}%)
                  </td>
                  <td>
                    {fmtDate(r.offer.lastSyncedAt)} ({r.offer.syncStatus})
                  </td>
                  <td>
                    {r.eligible
                      ? `Eligible — score ${r.score.toFixed(1)}`
                      : `Not eligible: ${r.reasons.join("; ")}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </main>
  );
}
