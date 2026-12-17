import { useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { Button, ButtonLink } from "@/components/ui/button";
import { fetchOrder, isSignedIn, requestReturn, type OrderDetail } from "@/lib/backend";

const money = (c: number) => `$${(c / 100).toFixed(2)}`;
export function OrderDetailPage({ id }: { id: string }) {
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!isSignedIn()) { Promise.resolve().then(() => setError("Sign in to see this order.")); return; }
    fetchOrder(id).then(setDetail).catch((e) => setError(e instanceof Error ? e.message : "Order unavailable."));
  }, [id]);
  async function onReturn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await requestReturn(id, String(f.get("reason") ?? ""), String(f.get("detail") ?? ""));
      setNotice("Return request sent. We'll review it and email you.");
    } catch (err) { setNotice(err instanceof Error ? err.message : "Return could not be filed."); }
  }
  return (
    <StoreShell activeTab="account"><Container className="py-8 md:py-10">
      <Breadcrumbs items={[{ label: "Your account", href: "/account" }, { label: "Orders", href: "/account/orders" }, { label: "Order" }]} />
      {error ? <div className="mt-8 rounded-card bg-ploy-neutral-primary-s2 p-8 text-center"><p className="font-bold">{error}</p><ButtonLink href="/account" className="mt-5">Sign in</ButtonLink></div>
      : !detail ? <div className="mt-8 h-64 rounded-card bg-ploy-neutral-primary-s2" aria-busy="true" />
      : <>
        <h1 className="mt-5 font-heading typography-heading text-4xl md:text-5xl">Order {detail.order.order_number}</h1>
        <p className="mt-2 text-ploy-text-secondary">{detail.order.status.replaceAll("_", " ")} · {money(detail.order.total_cents)}</p>
        <section className="mt-8 rounded-card border border-ploy-border-primary p-6">
          <h2 className="font-heading typography-heading text-2xl">Items</h2>
          <ul className="mt-4 flex flex-col gap-2">{detail.items.map((i) => <li key={i.id} className="flex justify-between gap-3"><span>{i.products?.name ?? "Item"} × {i.quantity}</span><span className="font-semibold">{money(i.unit_price_cents * i.quantity)}</span></li>)}</ul>
        </section>
        <section className="mt-6 rounded-card border border-ploy-border-primary p-6">
          <h2 className="font-heading typography-heading text-2xl">Package tracking</h2>
          {detail.tracking?.hasTracking ? <p className="mt-3">{detail.tracking.carrier ?? "Carrier"} · {detail.tracking.trackingNumber} · {(detail.tracking.shipmentStatus ?? "").replaceAll("_", " ")}
            {detail.tracking.trackingUrl ? <> · <a className="font-bold text-ploy-accent-primary hover:underline" href={detail.tracking.trackingUrl} target="_blank" rel="noreferrer">Track package</a></> : null}</p>
          : <p className="mt-3 text-ploy-text-secondary">Tracking will show here as soon as the supplier hands your parcel to the carrier.</p>}
          {detail.timeline?.length ? <ol className="mt-5 flex flex-col gap-4">{detail.timeline.map((stage) => (
            <li key={stage.id} className="flex gap-3">
              <span aria-hidden="true" className={`mt-1 h-3 w-3 shrink-0 rounded-full ${stage.state === "completed" ? "bg-ploy-accent-primary" : stage.state === "current" ? "border-2 border-ploy-accent-primary" : "bg-ploy-neutral-primary-s2"}`} />
              <span><span className="font-bold">{stage.label}</span>
              <span className="ml-2 text-xs font-semibold uppercase tracking-wide text-ploy-text-secondary">{stage.state === "current" ? "In progress" : stage.state}</span>
              <span className="block text-sm text-ploy-text-secondary">{stage.message}</span></span>
            </li>))}</ol> : null}
          {detail.events.length ? <ul className="mt-4 flex flex-col gap-2 text-sm">{detail.events.map((ev) => <li key={ev.id}>{new Date(ev.created_at).toLocaleString()} — {ev.message ?? ev.event_type.replaceAll("_", " ")}</li>)}</ul> : null}
        </section>
        <section className="mt-6 rounded-card bg-ploy-neutral-primary-s2 p-6">
          <h2 className="font-heading typography-heading text-2xl">Returns and refunds</h2>
          {detail.returns.length ? <ul className="mt-3 flex flex-col gap-2 text-sm">{detail.returns.map((r) => <li key={r.id}>{new Date(r.requested_at).toLocaleDateString()} — {r.reason} · {r.status.replaceAll("_", " ")}</li>)}</ul> : null}
          <form onSubmit={onReturn} className="mt-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Reason
              <select name="reason" required className="h-12 rounded-input border border-ploy-input-border bg-ploy-neutral-primary-s0 px-5">
                <option>Damaged or defective</option><option>Wrong item</option><option>Changed my mind</option><option>Never arrived</option><option>Other</option>
              </select></label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Details
              <textarea name="detail" rows={3} className="rounded-xl border border-ploy-input-border bg-ploy-neutral-primary-s0 px-5 py-3" /></label>
            <Button type="submit" size="lg" className="self-start">Request return</Button>
            {notice ? <p role="status" className="text-sm font-semibold">{notice}</p> : null}
          </form>
        </section>
      </>}
    </Container></StoreShell>
  );
}
