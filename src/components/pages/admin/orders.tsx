import { useEffect, useState } from "react";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { ButtonLink } from "@/components/ui/button";
import { fetchAdminOrders, isSignedIn, type AdminOrder } from "@/lib/backend";

const money = (c: number | null) => (c === null ? "—" : `$${(c / 100).toFixed(2)}`);
const label = (v: string | null) => (v ?? "—").replaceAll("_", " ");

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!isSignedIn()) { Promise.resolve().then(() => setError("Sign in with the admin account to see order operations.")); return; }
    fetchAdminOrders().then(setOrders).catch((e) => setError(e instanceof Error ? e.message : "Order operations unavailable."));
  }, []);
  return (
    <StoreShell activeTab="account"><Container className="py-8 md:py-10">
      <h1 className="font-heading typography-heading text-4xl md:text-5xl">Order operations</h1>
      <p className="mt-2 text-ploy-text-secondary">Routine orders run automatically. You only handle exceptions. Personal money never funds supplier orders — short settled funds queue the order.</p>
      {error ? <div className="mt-8 rounded-card bg-ploy-neutral-primary-s2 p-8 text-center"><p className="font-bold">{error}</p><ButtonLink href="/account" className="mt-5">Sign in</ButtonLink></div>
      : !orders ? <div className="mt-8 h-64 rounded-card bg-ploy-neutral-primary-s2" aria-busy="true" />
      : orders.length === 0 ? <div className="mt-8 rounded-card bg-ploy-neutral-primary-s2 p-8 text-center"><p className="font-bold">No orders yet</p><p className="mt-1 text-sm text-ploy-text-secondary">Payment, supplier, shipping, exceptions and profit per order will show here.</p></div>
      : <div className="mt-8 flex flex-col gap-4">{orders.map((o) => (
        <section key={o.id} className="rounded-card border border-ploy-border-primary p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading typography-heading text-2xl">Order {o.orderNumber}</h2>
            <p className="font-semibold">{money(o.totalCents)} · est. profit {money(o.estimatedProfitCents)}</p>
          </div>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div><dt className="font-bold">Payment</dt><dd>{label(o.paymentStatus)}</dd></div>
            <div><dt className="font-bold">Fulfillment</dt><dd>{label(o.fulfillmentStatus)}</dd></div>
            <div><dt className="font-bold">Shipping</dt><dd>{label(o.shippingStatus)}</dd></div>
            <div><dt className="font-bold">Supplier</dt><dd>{o.supplier ? `${o.supplier.name ?? "Supplier"} · ${label(o.supplier.status)} · cost ${money(o.supplier.costCents)}` : "Not selected yet"}</dd></div>
            <div><dt className="font-bold">Tracking</dt><dd>{o.tracking?.trackingNumber ? `${o.tracking.carrier ?? "Carrier"} · ${o.tracking.trackingNumber}` : "Added when carrier receives package"}</dd></div>
            <div><dt className="font-bold">Refunded</dt><dd>{money(o.refundedCents)}</dd></div>
          </dl>
          {o.exception ? <p role="alert" className="mt-4 rounded-card bg-ploy-neutral-primary-s2 p-4 text-sm"><span className="font-bold">Needs attention:</span> {o.exception.details}</p> : null}
          <ol className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ploy-text-secondary">
            {o.timeline.map((stage) => <li key={stage.id} className={stage.state === "completed" ? "font-bold text-ploy-text-primary" : undefined}>{stage.label}{stage.state === "current" ? " · in progress" : ""}</li>)}
          </ol>
        </section>))}</div>}
    </Container></StoreShell>
  );
}
