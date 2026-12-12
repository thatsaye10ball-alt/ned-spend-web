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
  ArrowLeftRight, MessageSquare, Warehouse, CircleHelp, DollarSign,
  TrendingUp, Truck, Import, SlidersHorizontal, ArrowRight,
} from "lucide-react";
import { getSessionUser } from "../../../lib/supabase-server";
import { SEED_PRODUCTS } from "../../../lib/seed-products";
import { SEED_SUPPLIER_DATA } from "../../../lib/seed-supplier-offers";
import {
  availableStock,
  selectBestSupplier,
} from "../../../lib/supplier-selection";
import { computeAnalytics } from "../../../lib/analytics";
import { REAL_CANDIDATES_120, real120Summary } from "../../../lib/real-candidates-120";
import { SUPPLIER_RECORDS, DEPARTMENTS } from "../../../lib/supplier-records";
import { POLICIES } from "../../../lib/policies";
import { CATEGORIES } from "../../../lib/catalog";
import { buildImportReviewQueue, PILOT_ALLOCATION } from "../../../lib/supplier-candidates";
import { OUTREACH_QUEUE, OUTREACH_SENDING_ENABLED, buildOutreachMessage } from "../../../lib/outreach";
import { OUTREACH_120, OUTREACH_120_COUNTS, validateOutreach120 } from "../../../lib/outreach-120";
import { OUTREACH_LOG, SUPPLIER_SIGNALS, validateOutreachLog, recommendSupplier } from "../../../lib/supplier-outreach-log";
import { CONNECTIONS } from "../../../lib/connections";
import { CATEGORY_MARGIN_TARGETS } from "../../../lib/smart-pricing";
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
    title: "Control center",
    description: "NED SPEND admin inventory dashboard — products monitored, stock, sync status and the best eligible supplier per product.",
    path: "/admin/inventory",
    noindex: true,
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

/** "pending_review" -> "Pending review" — raw enum values never show. */
function statusLabel(value: string): string {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function DarkStat({ value, label, sub, icon }: { value: string; label: string; sub: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-[12px] border border-white/10 bg-[#12263f] p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wide text-white/55">{label}</span>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-[#7db8f0]">{icon}</span>
      </div>
      <b className="mt-1 block font-display text-[26px] font-extrabold leading-none text-white">{value}</b>
      <span className="mt-1.5 block text-[11px] leading-snug text-white/50">{sub}</span>
    </div>
  );
}

const ADMIN_NAV: { group: string; items: { label: string; icon: typeof LayoutDashboard; active?: boolean; href?: string }[] }[] = [
  { group: "General", items: [
    { label: "Overview", icon: LayoutDashboard, active: true, href: "#overview" },
    { label: "Connections", icon: PlugZap, href: "#connections" },
    { label: "Outreach queue", icon: MessageSquare, href: "#outreach" },
  ]},
  { group: "Tools", items: [
    { label: "Import queue", icon: Import, href: "#import-queue" },
    { label: "Inventory", icon: Warehouse, href: "#inventory" },
    { label: "Orders & exceptions", icon: ShoppingCart, href: "#exceptions" },
    { label: "Pricing & margins", icon: SlidersHorizontal, href: "#pricing" },
    { label: "Suppliers", icon: Users, href: "#outreach" },
    { label: "Returns & refunds", icon: RotateCcw, href: "#exceptions" },
  ]},
  { group: "Support", items: [
    { label: "Settings", icon: Settings },
    { label: "Help", icon: CircleHelp },
  ]},
];

const AUTOMATION_FLOW = [
  { title: "Supplier catalog", sub: "Products, images, costs and stock from approved suppliers" },
  { title: "NED SPEND product system", sub: "Import, verify permissions, calculate margins (35% floor), approve, publish" },
  { title: "Customer places order", sub: "Payment confirmed first — no supplier order before payment" },
  { title: "Supplier receives order", sub: "API or approved integration, idempotent, exception queue on failure" },
  { title: "Tracking to customer", sub: "Supplier ships direct; tracking syncs to the customer account" },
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
  const importQueue = buildImportReviewQueue(REAL_CANDIDATES_120);
  const realSummary = real120Summary();
  const bySupplier = realSummary.bySupplier;
  const byCategory = realSummary.byCategory;
  const outreachPreview = buildOutreachMessage("CJdropshipping");
  const outreachLogErrors = validateOutreachLog(OUTREACH_LOG);
  const supplierRecommendation = recommendSupplier();
  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  return (
    <PageShell backHref="/" eyebrow="NED SPEND · ADMIN" title="Control center">
      <div className="rounded-[18px] bg-[#0b1626] p-4 text-white shadow-[0_24px_60px_rgba(11,22,38,0.35)] max-[640px]:p-3">
      <div className="grid items-start gap-4 lg:grid-cols-[196px_minmax(0,1fr)]">
        {/* Dark control-center sidebar (reference dashboard). Sections
            other than Overview are not built yet — disabled "Soon",
            never fake working links. */}
        <aside className="rounded-[12px] border border-white/10 bg-[#0e1e36] p-2 max-lg:hidden" aria-label="Admin sections">
          {ADMIN_NAV.map((g) => (
            <div key={g.group} className="mb-2">
              <p className="m-0 px-2.5 pb-1 pt-2 text-[10px] font-extrabold uppercase tracking-[1.2px] text-white/40">{g.group}</p>
              <ul className="m-0 list-none p-0">
                {g.items.map((item) => (
                  <li key={item.label}>
                    {item.href ? (
                      <a href={item.href} className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] no-underline ${item.active ? "bg-[#1769C2] font-bold text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`} aria-current={item.active ? "page" : undefined}>
                        <item.icon size={16} /> {item.label}
                      </a>
                    ) : (
                      <span className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-white/35" aria-disabled="true" title="Not built yet">
                        <item.icon size={16} /> {item.label}
                        <span className="ml-auto rounded-full border border-white/15 px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wide">Soon</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="border-t border-white/10 px-2.5 py-3 text-[11px] leading-relaxed text-white/50">
            Revenue is never shown as profit — sales, gross profit and contribution stay separate.
          </div>
        </aside>
        <div className="min-w-0">
      <div className="rounded-[10px] border border-[#ffd34d]/30 bg-[#ffd34d]/10 px-3 py-2.5 text-[12px] leading-relaxed text-[#ffe9a8]">
        <strong>Pre-launch preview.</strong> No live supplier feeds or
        payments are connected yet — stock and costs below are seed /
        research figures, not live inventory or contracts. Signed in as
        admin ({user.email ?? "admin"}); this page is restricted to the
        admin role.
        <span className="mt-2 flex flex-wrap gap-1.5">
          {["Catalog: draft only", "Automatic purchasing: OFF", "Outreach auto-send: OFF", "Margin floor: 35%", "Publish gate: written permission + approval"].map((chip) => (
            <span key={chip} className="rounded-full border border-[#ffd34d]/35 px-2 py-0.5 text-[10.5px] font-bold">{chip}</span>
          ))}
        </span>
      </div>

      <h2 id="overview" className="mb-3 mt-5 scroll-mt-4 font-display text-[16px] font-extrabold">Performance overview</h2>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <DarkStat value={money(sales.totals.revenueCents)} label="Total revenue" sub="No orders yet — checkout not connected" icon={<DollarSign size={18} />} />
        <DarkStat value={String(sales.totals.orders)} label="Total orders" sub="Paid orders only; cancelled/pending excluded" icon={<ShoppingCart size={18} />} />
        <DarkStat value={String(rows.length)} label="Total products" sub={`${lowStock} low-stock · ${outOfStock} out of stock · ${syncErrors} sync errors (seed)`} icon={<Boxes size={18} />} />
        <DarkStat value="—" label="Total customers" sub="No customer accounts with orders yet" icon={<Users size={18} />} />
        <DarkStat value={money(sales.totals.grossProfitCents)} label="Gross profit" sub="Revenue − supplier cost − shipping − fees − refunds" icon={<TrendingUp size={18} />} />
        <DarkStat value={money(sales.totals.grossProfitCents)} label="Contribution profit" sub="After variable costs; ads counted when entered" icon={<BarChart3 size={18} />} />
        <DarkStat value="0" label="Awaiting fulfillment" sub="Orders paid, supplier not yet shipped" icon={<Package size={18} />} />
        <DarkStat value="0" label="In transit" sub="Shipped, tracking active, not delivered" icon={<Truck size={18} />} />
      </div>

      <div className="mt-4 grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-[12px] border border-white/10 bg-[#12263f] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="m-0 font-display text-[15px] font-extrabold">Sales performance</h3>
            <span className="text-[11px] text-white/50">Revenue vs contribution, once orders exist</span>
          </div>
          {sales.totals.orders === 0 ? (
            <>
              <svg viewBox="0 0 560 170" className="mt-3 w-full" role="img" aria-label="Sales performance chart — no orders yet">
                <defs>
                  <linearGradient id="admin-sales-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1769C2" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#1769C2" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[35, 75, 115, 150].map((y) => <line key={y} x1="8" y1={y} x2="552" y2={y} stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1" />)}
                <path d="M8 150 L552 150 L552 160 L8 160 Z" fill="url(#admin-sales-fill)" />
                <polyline points="8,150 120,150 232,150 344,150 456,150 552,150" fill="none" stroke="#5ea3e8" strokeWidth="2.5" strokeDasharray="6 5" />
                {["Jan", "Mar", "May", "Jul", "Sep", "Nov"].map((m, i) => (
                  <text key={m} x={20 + i * 104} y="168" fill="#ffffff" fillOpacity="0.4" fontSize="10">{m}</text>
                ))}
              </svg>
              <p className="m-0 text-[12px] leading-relaxed text-white/55">No orders yet — the chart stays flat and empty until a real paid order is recorded. Nothing is estimated or filled in.</p>
            </>
          ) : (
            <p className="mt-3 text-[12px] leading-relaxed text-white/70">
              {sales.totals.orders} order{sales.totals.orders === 1 ? "" : "s"} · revenue {money(sales.totals.revenueCents)} · supplier cost {money(sales.totals.supplierCostCents)} · shipping {money(sales.totals.shippingCents)} · fees {money(sales.totals.paymentFeeCents)} · refunds {money(sales.totals.refundCents)} · gross profit <strong className="text-white">{money(sales.totals.grossProfitCents)}</strong> ({sales.totals.marginPercent.toFixed(1)}% margin).
            </p>
          )}
        </section>
        <section className="rounded-[12px] border border-white/10 bg-[#12263f] p-4">
          <h3 className="m-0 font-display text-[15px] font-extrabold">Top selling products</h3>
          <p className="mb-0 mt-3 text-[12px] leading-relaxed text-white/55">No sales yet. Ranked by real paid orders once they exist — never by invented counts.</p>
          <h3 className="mb-0 mt-5 font-display text-[15px] font-extrabold">Stock level <span className="text-[11px] font-bold text-white/40">(seed)</span></h3>
          <ul className="m-0 mt-3 list-none space-y-3 p-0">
            {rows.map(({ product, totalStock, totalAvailable }) => (
              <li key={product.slug}>
                <div className="flex items-baseline justify-between gap-2 text-[12px]">
                  <span className="truncate text-white/80">{product.name}</span>
                  <span className="shrink-0 tabular-nums text-white/50">{totalAvailable}/{totalStock} units</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10" role="img" aria-label={`${product.name}: ${totalAvailable} of ${totalStock} units available (seed)`}>
                  <div className="h-full rounded-full bg-[#ffd34d]" style={{ width: `${totalStock > 0 ? Math.min(100, (totalAvailable / totalStock) * 100) : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-[12px] border border-white/10 bg-[#12263f] p-4">
          <h3 className="m-0 font-display text-[15px] font-extrabold">Recent orders</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-white/10 text-white/45">
                  <th className="py-2 pr-3 font-bold">Order ID</th>
                  <th className="py-2 pr-3 font-bold">Customer</th>
                  <th className="py-2 pr-3 font-bold">Date</th>
                  <th className="py-2 pr-3 font-bold">Total</th>
                  <th className="py-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr><td colSpan={5} className="py-4 text-white/55">No orders yet. Customer orders, supplier orders and tracking will list here.</td></tr>
              </tbody>
            </table>
          </div>
        </section>
        <section className="rounded-[12px] border border-white/10 bg-[#12263f] p-4">
          <h3 className="m-0 font-display text-[15px] font-extrabold">System overview</h3>
          <ul className="m-0 mt-3 list-none space-y-2 p-0 text-[12px] text-white/65">
            {CONNECTIONS.slice(0, 6).map((c) => (
              <li key={c.name} className="flex items-center gap-2">
                {c.status === "live"
                  ? <CircleCheck size={14} className="shrink-0 text-[#4ade80]" />
                  : <TriangleAlert size={14} className="shrink-0 text-[#ffd34d]" />}
                {c.name}: {statusLabel(c.status)}
              </li>
            ))}
            <li><a href="#connections" className="text-[#7db8f0]">Full connection checklist ↓</a></li>
          </ul>
        </section>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { icon: <RotateCcw size={17} />, title: "Refunds & returns", sub: "0 requests — reviewed before any refund completes" },
          { icon: <BarChart3 size={17} />, title: "Product performance", sub: "Units, revenue and contribution per product once orders exist" },
          { icon: <Users size={17} />, title: "Supplier performance", sub: "Delivery, defects, cancellations per approved supplier" },
          { icon: <Import size={17} />, title: "Import & approval", sub: "Review queue: publish-ready / needs-review / rejected" },
          { icon: <SlidersHorizontal size={17} />, title: "Pricing & margin controls", sub: "35% contribution floor · category targets 35–50% · admin approval below floor" },
          { icon: <ArrowLeftRight size={17} />, title: "Transactions", sub: "Payment references and status once Stripe connects" },
          { icon: <MessageSquare size={17} />, title: "Messages", sub: "Customer support and supplier replies in one place" },
          { icon: <Settings size={17} />, title: "Settings", sub: "Shipping, tax, payment, policies, permissions" },
        ].map((c) => (
          <section key={c.title} className="rounded-[12px] border border-white/10 bg-[#12263f] p-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[#7db8f0]">{c.icon}</span>
            <h3 className="mb-0 mt-2.5 font-display text-[13.5px] font-extrabold">{c.title}</h3>
            <p className="mb-0 mt-1 text-[11.5px] leading-relaxed text-white/55">{c.sub}</p>
          </section>
        ))}
      </div>

      <section className="mt-3 rounded-[12px] border border-white/10 bg-[#12263f] p-4">
        <h3 className="m-0 font-display text-[15px] font-extrabold">Supplier automation</h3>
        <p className="mb-0 mt-1 text-[12px] text-white/55">Supplier connection layer stays separate from the storefront design, so suppliers can be added without rebuilding the shop. Automatic purchasing stays off until test orders, reconciliation and refunds are proven.</p>
        <ol className="m-0 mt-4 grid list-none gap-2 p-0 md:grid-cols-5">
          {AUTOMATION_FLOW.map((step, i) => (
            <li key={step.title} className="relative rounded-[10px] border border-white/10 bg-[#0e1e36] p-3">
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#7db8f0]">Step {i + 1}</span>
              <b className="mt-1 block text-[13px] leading-snug">{step.title}</b>
              <span className="mt-1 block text-[11px] leading-relaxed text-white/55">{step.sub}</span>
              {i < AUTOMATION_FLOW.length - 1 && (
                <ArrowRight size={15} className="absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 text-[#7db8f0] md:block" aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>
      </section>


      <section id="import-queue" className="mt-3 scroll-mt-4 rounded-[12px] border border-white/10 bg-[#12263f] p-4">
        <h3 className="m-0 font-display text-[15px] font-extrabold">Product import queue — researched candidates (DRAFT only)</h3>
        <p className="mb-0 mt-1 text-[12px] leading-relaxed text-white/55">
          {REAL_CANDIDATES_120.length} real candidates (draft scorecard: cost verified {realSummary.costVerified}, shipping verified {realSummary.shippingVerified}, stock verified {realSummary.stockVerified}, photo terms-confirmed {realSummary.photoTermsConfirmed}, margin verified ≥35% {realSummary.marginVerifiedClears35}, conditional on shipping cap {realSummary.marginConditional}) from 2026-12-11 supplier audits
          ({Object.entries(bySupplier).map(([k, v]) => `${k} ${v}`).join(" · ")}).
          By category: {Object.entries(byCategory).map(([k, v]) => `${k} ${v}`).join(" · ")}.
          Pilot target ~40 ({Object.entries(PILOT_ALLOCATION).map(([k, v]) => `${k} ${v}`).join(" / ")}).
          Publish-ready: <strong className="text-white">{importQueue.publishReady.length}</strong> ·
          Needs review: <strong className="text-white">{importQueue.needsReview.length}</strong> ·
          Rejected: <strong className="text-white">{importQueue.rejected.length}</strong>.
          Nothing publishes without written photo + resale permission and human approval — costs stay in this admin view only.
        </p>
        <div className="mt-3 max-h-[520px] overflow-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead><tr className="border-b border-white/10 text-white/45">
              <th className="py-2 pr-3 font-bold">Candidate</th><th className="py-2 pr-3 font-bold">Supplier</th>
              <th className="py-2 pr-3 font-bold">Wholesale + ship</th><th className="py-2 pr-3 font-bold">Retail</th>
              <th className="py-2 pr-3 font-bold">Margin</th><th className="py-2 font-bold">Verdict / blockers</th>
            </tr></thead>
            <tbody>
              {[...importQueue.publishReady, ...importQueue.needsReview, ...importQueue.rejected].map(({ candidate, evaluation }) => (
                <tr key={`${candidate.supplier}-${candidate.name}`} className="border-b border-white/5 align-top">
                  <td className="py-2 pr-3 text-white/85">{candidate.name}<span className="block text-[10.5px] text-white/40">{candidate.category} · DRAFT</span></td>
                  <td className="py-2 pr-3 text-white/65">{candidate.supplier}</td>
                  <td className="py-2 pr-3 tabular-nums text-white/65">{candidate.wholesaleCents == null ? "hidden" : money(candidate.wholesaleCents)} + {candidate.shippingCents == null ? "locked" : money(candidate.shippingCents)}</td>
                  <td className="py-2 pr-3 tabular-nums text-white/65">{evaluation.retailCents == null ? "—" : money(evaluation.retailCents)}</td>
                  <td className="py-2 pr-3 tabular-nums text-white/65">{evaluation.marginPercent == null ? "verify" : `${evaluation.marginPercent.toFixed(1)}%`}</td>
                  <td className="py-2 text-white/55"><strong className={evaluation.publishReady ? "text-[#4ade80]" : evaluation.verdict === "reject" ? "text-[#f87171]" : "text-[#ffd34d]"}>{evaluation.publishReady ? "publish-ready" : evaluation.verdict}</strong><span className="block text-[10.5px]">{evaluation.reasons.join("; ")}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <section id="pricing" className="scroll-mt-4 rounded-[12px] border border-white/10 bg-[#12263f] p-4">
          <h3 className="m-0 font-display text-[15px] font-extrabold">Pricing &amp; margins</h3>
          <p className="mb-0 mt-1 text-[12px] leading-relaxed text-white/55">35% contribution floor after product + shipping + payment fees + refund reserve + ad allocation; 40–50% when possible. Competitor prices never cap below the floor. Below-floor publish needs explicit admin approval.</p>
          <ul className="m-0 mt-3 list-none space-y-1.5 p-0 text-[12px] text-white/65">
            {Object.entries(CATEGORY_MARGIN_TARGETS).map(([cat, t]) => (
              <li key={cat} className="flex justify-between gap-2"><span>{cat}</span><span className="tabular-nums">{t.minPercent}–{t.maxPercent}% (default {t.defaultPercent}%)</span></li>
            ))}
          </ul>
        </section>
        <section id="exceptions" className="scroll-mt-4 rounded-[12px] border border-white/10 bg-[#12263f] p-4">
          <h3 className="m-0 font-display text-[15px] font-extrabold">Orders, fulfillment exceptions &amp; returns</h3>
          <p className="mb-0 mt-1 text-[12px] leading-relaxed text-white/55">No orders yet — checkout payment is disabled until Stripe. When paid orders exist: payment verified first, supplier selected by cost/stock/delivery/reliability, inventory reserved atomically, idempotent supplier order, tracking to customer account. No eligible supplier, stale stock, or below-floor margin routes here as an exception — never ordered blindly. Returns stay pending review until a real refund is issued.</p>
          <p className="mb-0 mt-2 text-[12px] text-white/65">Exceptions now: <strong className="text-white">0</strong> · Returns pending: <strong className="text-white">0</strong> · Automatic purchasing: <strong className="text-[#ffd34d]">OFF until test orders pass</strong></p>
        </section>
      </div>

      <section id="suppliers" className="mt-3 scroll-mt-4 rounded-[12px] border border-white/10 bg-[#12263f] p-4">
        <h3 className="m-0 font-display text-[15px] font-extrabold">Supplier records &amp; catalog data</h3>
        <p className="mb-0 mt-1 text-[12px] leading-relaxed text-white/55">
          {REAL_CANDIDATES_120.length} real draft candidates · {rows.length} seed bundle products · {DEPARTMENTS.length} departments ({CATEGORIES.length} storefront category groups) · {POLICIES.length} policy drafts · {OUTREACH_QUEUE.length} outreach targets · {CONNECTIONS.length} connection checks. Every candidate stays a draft — nothing is published or purchasable until written photo/resale permission and owner approval are on record.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead><tr className="border-b border-white/10 text-white/45"><th className="py-2 pr-3 font-bold">Supplier</th><th className="py-2 pr-3 font-bold">Status</th><th className="py-2 pr-3 font-bold">Candidates</th><th className="py-2 pr-3 font-bold">Photo / resale</th><th className="py-2 font-bold">Feed · returns · notes</th></tr></thead>
            <tbody>
              {SUPPLIER_RECORDS.map((r) => (
                <tr key={r.supplier} className="border-b border-white/5 align-top">
                  <td className="py-2 pr-3 text-white/85">{r.supplier}<span className="block text-[10.5px] text-white/40">{r.plan}{r.accountRef ? ` · ${r.accountRef}` : ""}</span></td>
                  <td className="py-2 pr-3 text-white/65">{statusLabel(r.status)}</td>
                  <td className="py-2 pr-3 tabular-nums text-white/65">{r.candidatesImported}</td>
                  <td className="py-2 pr-3 text-white/65">{r.imagePermission} / {r.resalePermission}</td>
                  <td className="py-2 text-white/55">{r.feed}<span className="block text-[10.5px]">Returns: {r.returns}</span><span className="block text-[10.5px] text-white/40">{r.notes}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="outreach" className="mt-3 scroll-mt-4 rounded-[12px] border border-white/10 bg-[#12263f] p-4">
        <h3 className="m-0 font-display text-[15px] font-extrabold">Supplier outreach log — numbered, never the same supplier twice per batch</h3>
        <p className="mb-0 mt-1 text-[12px] leading-relaxed text-white/55">Every send logged in order (docs/SUPPLIER_OUTREACH_LOG.md). Duplicate-send guard: <strong className={outreachLogErrors.length ? "text-[#ff8a7a]" : "text-[#4ade80]"}>{outreachLogErrors.length ? outreachLogErrors.join("; ") : "clean — no supplier repeats in any batch"}</strong>. Follow-ups are a new batch, never a repeat. Auto-send and auto-buy are always OFF — the scorecard recommends, the owner decides.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead><tr className="border-b border-white/10 text-white/45"><th className="py-2 pr-3 font-bold"># · Batch</th><th className="py-2 pr-3 font-bold">Supplier · channel · account</th><th className="py-2 pr-3 font-bold">Sent · logo · confirmation</th><th className="py-2 pr-3 font-bold">Reply · outcome</th><th className="py-2 pr-3 font-bold">Permission / photo / feed</th><th className="py-2 font-bold">Next follow-up</th></tr></thead>
            <tbody>
              {OUTREACH_LOG.map((e) => (
                <tr key={e.seq} className="border-b border-white/5 align-top">
                  <td className="py-2 pr-3 tabular-nums text-white/85">#{e.seq}<span className="block text-[10.5px] text-white/40">batch {e.batch}</span></td>
                  <td className="py-2 pr-3 text-white/85">{e.supplier}<span className="block text-[10.5px] text-white/40">{e.channel}{e.accountId ? ` · ${e.accountId}` : ""}</span></td>
                  <td className="py-2 pr-3 text-white/65">{e.sentDate ?? "pending report"}<span className="block text-[10.5px] text-white/40">logo: {e.logoSignature}{e.confirmation ? ` · ${e.confirmation}` : ""}</span></td>
                  <td className="py-2 pr-3 text-white/65">{statusLabel(e.replyStatus)}<span className="block text-[10.5px] text-white/40">{statusLabel(e.outcome)}</span></td>
                  <td className="py-2 pr-3 text-white/65">{e.answers.permission} / {e.answers.photo} / {e.answers.feed}</td>
                  <td className="py-2 text-white/55">{e.nextFollowUp}<span className="block text-[10.5px] text-white/40">{e.notes}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4 className="mb-0 mt-4 font-display text-[13px] font-extrabold">Learning scorecard — always optimizing to the best decision</h4>
        <p className="mb-0 mt-1 text-[12px] leading-relaxed text-white/55">Signals: reply speed, permission clarity, feed/API, shipping, margin, returns. Unknown = unmeasured, never guessed; confidence shows how much is measured. Permission/photo unconfirmed blocks publishing at any score.</p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead><tr className="border-b border-white/10 text-white/45"><th className="py-2 pr-3 font-bold">Rank · supplier</th><th className="py-2 pr-3 font-bold">Score · confidence</th><th className="py-2 pr-3 font-bold">Strengths</th><th className="py-2 font-bold">Blockers · evidence</th></tr></thead>
            <tbody>
              {supplierRecommendation.ranked.map((r, i) => (
                <tr key={r.supplier} className="border-b border-white/5 align-top">
                  <td className="py-2 pr-3 text-white/85">{i + 1}. {r.supplier}</td>
                  <td className="py-2 pr-3 tabular-nums text-white/65">{r.score ?? "unmeasured"}{r.score !== null ? ` · ${r.confidence}% measured` : ""}</td>
                  <td className="py-2 pr-3 text-white/65">{r.strengths.length ? r.strengths.join(", ") : "—"}</td>
                  <td className="py-2 text-white/55">{r.blockers.length ? r.blockers.join("; ") : "none"}<span className="block text-[10.5px] text-white/40">{SUPPLIER_SIGNALS.find((s) => s.supplier === r.supplier)?.evidence}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mb-0 mt-3 rounded-[10px] border border-[#4ade80]/25 bg-[#4ade80]/10 px-3 py-2 text-[12px] leading-relaxed text-[#c9f5d8]"><strong>Recommended decision:</strong> {supplierRecommendation.decision}</p>
        <h4 className="mb-0 mt-4 font-display text-[13px] font-extrabold">Supplier outreach queue — owner-approved, one by one</h4>
        <p className="mb-0 mt-1 text-[12px] leading-relaxed text-white/55">Website first, then outreach. Sending from this page is <strong className="text-[#ffd34d]">{OUTREACH_SENDING_ENABLED ? "ON" : "OFF"}</strong> — this queue sends nothing. When the owner approves, messages go one by one, personalized per supplier, never bulk-spam.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead><tr className="border-b border-white/10 text-white/45"><th className="py-2 pr-3 font-bold">Supplier</th><th className="py-2 pr-3 font-bold">Status</th><th className="py-2 font-bold">Next step</th></tr></thead>
            <tbody>
              {OUTREACH_QUEUE.map((t) => (
                <tr key={t.supplier} className="border-b border-white/5 align-top">
                  <td className="py-2 pr-3 text-white/85">{t.supplier}<span className="block text-[10.5px] text-white/40">{t.channel}{t.accountRef ? ` · ${t.accountRef}` : ""}</span></td>
                  <td className="py-2 pr-3 text-white/65">{statusLabel(t.status)}</td>
                  <td className="py-2 text-white/55">{t.nextStep}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4 className="mb-0 mt-4 font-display text-[13px] font-extrabold">120 supplier outreach queue — 20 per platform, never the same supplier again</h4>
        <p className="mb-0 mt-1 text-[12px] leading-relaxed text-white/55">{OUTREACH_120_COUNTS.total} unique targets (CJ/Printful/Wholesale2B/TopDawg/Doba/Alibaba × 20) · {OUTREACH_120_COUNTS.sent} sent 2026-12-11 · {OUTREACH_120_COUNTS.skipped} skipped (logged) · {OUTREACH_120_COUNTS.confirmContactFirst} confirm contact first · {OUTREACH_120_COUNTS.queuedEligibilityCheck} eligibility-check queued · {OUTREACH_120_COUNTS.queued} still queued · duplicate guard: <strong className={validateOutreach120().length ? "text-[#ff8a7a]" : "text-[#4ade80]"}>{validateOutreach120().length ? validateOutreach120().join("; ") : "clean — 120 unique, 20 per platform"}</strong>. Full list: docs/OUTREACH_120.md. Permission unknown until reply; sent/skipped/queued status and reasons are recorded per target in lib/outreach-120.ts and docs/OUTREACH_120.md.</p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead><tr className="border-b border-white/10 text-white/45"><th className="py-2 pr-3 font-bold"># · supplier</th><th className="py-2 pr-3 font-bold">Category · platform batch</th><th className="py-2 pr-3 font-bold">Contact</th><th className="py-2 font-bold">Score · status</th></tr></thead>
            <tbody>
              {OUTREACH_120.slice(0, 20).map((e) => (
                <tr key={e.seq} className="border-b border-white/5 align-top">
                  <td className="py-2 pr-3 text-white/85">#{e.seq} {e.name}</td>
                  <td className="py-2 pr-3 text-white/65">{e.category}<span className="block text-[10.5px] text-white/40">{e.platform}{e.accountId ? ` · ${e.accountId}` : ""}</span></td>
                  <td className="py-2 pr-3 text-white/55">{e.contact}</td>
                  <td className="py-2 tabular-nums text-white/65">{e.score} · {statusLabel(e.status)}{e.statusNote ? <span className="block text-[10.5px] text-white/40">{e.statusNote}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mb-0 mt-1 text-[11px] text-white/40">Showing top 20 by score; all 120 in docs/OUTREACH_120.md and lib/outreach-120.ts.</p>
        <details className="mt-3 rounded-[10px] border border-white/10 bg-[#0e1e36] p-3">
          <summary className="cursor-pointer text-[12px] font-bold text-[#7db8f0]">Preview professional template (personalized per supplier)</summary>
          <p className="mb-0 mt-2 text-[12px] font-bold text-white/80">Subject: {outreachPreview.subject}</p>
          <pre className="mb-0 mt-1 whitespace-pre-wrap font-sans text-[12px] leading-relaxed text-white/60">{outreachPreview.body}</pre>
        </details>
      </section>

      <section id="connections" className="mt-3 scroll-mt-4 rounded-[12px] border border-white/10 bg-[#12263f] p-4">
        <h3 className="m-0 font-display text-[15px] font-extrabold">Connection checklist — what is live vs blocked</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead><tr className="border-b border-white/10 text-white/45"><th className="py-2 pr-3 font-bold">System</th><th className="py-2 pr-3 font-bold">Status</th><th className="py-2 font-bold">Detail / unblocked by</th></tr></thead>
            <tbody>
              {CONNECTIONS.map((c) => (
                <tr key={c.name} className="border-b border-white/5 align-top">
                  <td className="py-2 pr-3 text-white/85">{c.name}</td>
                  <td className={`py-2 pr-3 font-bold ${c.status === "live" ? "text-[#4ade80]" : "text-[#ffd34d]"}`}>{statusLabel(c.status)}</td>
                  <td className="py-2 text-white/55">{c.detail}<span className="block text-[10.5px] text-white/40">Unblocked by: {c.unblockedBy}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <h3 id="inventory" className="mb-1 mt-6 scroll-mt-4 font-display text-[15px] font-extrabold">Inventory detail <span className="text-[11px] font-bold text-white/40">(seed supplier offers)</span></h3>
      {rows.map(({ product, supplierData, selection, offers, totalAvailable, syncProblems, status }) => (
        <section key={product.slug} className="mb-4 rounded-[12px] bg-white p-4 text-ink">
          <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">
            {product.name} — {product.category}
          </h3>
          <PageNote>
            ${product.price.toFixed(2)} retail · researched cost $
            {supplierData ? (supplierData.supplierCostCents / 100).toFixed(2) : "?"} · research margin{" "}
            {supplierData ? supplierData.researchMarginPercent : "?"}% before shipping/duty/ads ·{" "}
            {totalAvailable} units available across {offers.length}{" "}
            suppliers · status: <strong>{statusLabel(status)}</strong>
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
      </div>
    </PageShell>
  );
}
