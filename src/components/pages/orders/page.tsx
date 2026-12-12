import { useEffect, useState } from "react";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { ButtonLink } from "@/components/ui/button";
import { fetchOrders, isSignedIn, siteLinks, type OrderSummary } from "@/lib/backend";

const money = (c: number) => `$${(c / 100).toFixed(2)}`;
export function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!isSignedIn()) { Promise.resolve().then(() => setError("Sign in to see your orders and tracking.")); return; }
    fetchOrders().then(setOrders).catch((e) => setError(e instanceof Error ? e.message : "Orders unavailable."));
  }, []);
  return (
    <StoreShell activeTab="account"><Container className="py-8 md:py-10">
      <Breadcrumbs items={[{ label: "Your account", href: "/account" }, { label: "Orders" }]} />
      <h1 className="mt-5 mb-8 font-heading typography-heading text-4xl md:text-5xl">Your orders</h1>
      {error ? <div className="rounded-card bg-ploy-neutral-primary-s2 p-8 text-center"><p className="font-bold">{error}</p><ButtonLink href="/account" className="mt-5">Sign in</ButtonLink></div>
      : orders === null ? <div className="h-48 rounded-card bg-ploy-neutral-primary-s2" aria-busy="true" />
      : orders.length === 0 ? <div className="rounded-card bg-ploy-neutral-primary-s2 p-8 text-center"><p className="font-bold">No orders yet</p><p className="mt-1 text-sm text-ploy-text-secondary">When you order, tracking and returns will show here.</p><ButtonLink href="/deals" className="mt-5">Shop deals</ButtonLink></div>
      : <ul className="flex flex-col gap-3">{orders.map((o) => (
          <li key={o.id}><a href={siteLinks.order(o.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-ploy-border-primary p-5 hover:bg-ploy-neutral-primary-s2">
            <span><span className="block font-bold">Order {o.order_number}</span><span className="text-sm text-ploy-text-secondary">{new Date(o.created_at).toLocaleDateString()} · {o.status.replaceAll("_", " ")}</span></span>
            <span className="font-bold">{money(o.total_cents)}</span></a></li>))}</ul>}
    </Container></StoreShell>
  );
}
