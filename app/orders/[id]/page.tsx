// NED SPEND — order detail + tracking timeline (server component).
//
// Shows one of the signed-in customer's own orders: items, shipments
// with tracking numbers, and the status timeline from order_events
// (migration 0007). No fake tracking numbers: a shipment with no
// tracking number says so, and a missing timeline says the timeline is
// unavailable if the query fails — it never invents events.
//
// Styling: Tailwind utilities + shared ui components (PageShell, Table).
// The timeline keeps the bespoke .timeline class in globals.css.

import Link from "next/link";
import { getSessionUser } from "../../../lib/supabase-server";
import { fetchOrderDetail } from "../../../lib/order-queries";
import { formatCents } from "../../../lib/checkout-summary";
import ReturnRequestForm from "./ReturnRequestForm";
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
  InfoNote,
} from "../../../components/ui/page-shell";
import { siteMetadata } from "../../../lib/site";
import { safeTrackingUrl } from "../../../lib/tracking";

export function generateMetadata({ params }: { params: { id: string } }) {
  return siteMetadata({
    title: `Order ${params.id}`,
    description: `Track NED SPEND order ${params.id} — items, shipments and delivery updates.`,
    path: `/orders/${params.id}`,
    noindex: true,
  });
}

/** "pending_review" -> "Pending review" — raw status values never show. */
function statusLabel(value: string): string {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const EVENT_LABELS: Record<string, string> = {
  order_placed: "Order placed",
  payment_pending: "Payment pending",
  payment_confirmed: "Payment confirmed",
  payment_failed: "Payment failed",
  supplier_routed: "Sent to supplier",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  return_requested: "Return requested",
  return_approved: "Return approved",
  return_rejected: "Return rejected",
  refunded: "Refunded",
  cancelled: "Cancelled",
  note: "Update",
};

export default async function OrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getSessionUser();

  if (!user) {
    return (
      <PageShell backHref="/account/orders" backLabel="← Back to your orders" eyebrow="NED SPEND · ORDER" title="Order details">
        <PageNote>Sign in to see this order.</PageNote>
        <p className="mt-4">
          <Link
            href={`/auth/sign-in?next=/orders/${params.id}`}
            className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-brand px-5 text-sm font-bold text-white no-underline shadow-primary transition-colors hover:bg-brand-deep"
          >
            Sign in
          </Link>
        </p>
      </PageShell>
    );
  }

  const detail = await fetchOrderDetail(user.id, params.id);

  if (!detail) {
    return (
      <PageShell backHref="/account/orders" backLabel="← Back to your orders" eyebrow="NED SPEND · ORDER" title="Order not found">
        <PageNote>
          This order does not exist, does not belong to your account, or
          could not be loaded. Orders are only shown to the customer who
          placed them.
        </PageNote>
      </PageShell>
    );
  }

  const { order, items, shipments, events, eventsAvailable, returns, returnsAvailable } =
    detail;

  return (
    <PageShell backHref="/account/orders" backLabel="← Back to your orders" eyebrow={`NED SPEND · ORDER ${order.order_number}`} title={`Order ${order.order_number}`}>
      <PageNote>
        Placed {new Date(order.created_at).toLocaleString()} · Status:{" "}
        <b>{statusLabel(order.status)}</b>
        {order.shipping_city
          ? ` · Shipping to ${order.shipping_city}, ${order.shipping_state ?? ""} ${order.shipping_postal_code ?? ""}`
          : ""}
      </PageNote>

      <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Items</h3>
      {items.length === 0 ? (
        <PageNote>No items recorded for this order.</PageNote>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Unit price</TableHead>
              <TableHead>Line total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  {item.products ? (
                    <Link href={`/product/${item.products.slug}`} className="text-brand no-underline hover:underline">
                      {item.products.name}
                    </Link>
                  ) : (
                    "Product"
                  )}
                </TableCell>
                <TableCell>{item.quantity}</TableCell>
                <TableCell>{formatCents(item.unit_price_cents)}</TableCell>
                <TableCell>{formatCents(item.unit_price_cents * item.quantity)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <PageNote>
        Subtotal {formatCents(order.subtotal_cents)} · Shipping{" "}
        {formatCents(order.shipping_cents)} · Tax{" "}
        {formatCents(order.tax_cents)} · <b>Total {formatCents(order.total_cents)}</b>
      </PageNote>

      <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Shipments &amp; tracking</h3>
      {shipments.length === 0 ? (
        <PageNote>
          Not shipped yet — nothing has been handed to a carrier, so
          there is no tracking number to show. Tracking will appear
          here as soon as the supplier ships your order.
        </PageNote>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Carrier</TableHead>
              <TableHead>Tracking</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shipments.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.carrier ?? "—"}</TableCell>
                <TableCell>
                  {safeTrackingUrl(s.tracking_url) && s.tracking_number ? (
                    <a href={safeTrackingUrl(s.tracking_url) as string} target="_blank" rel="noreferrer" className="text-brand no-underline hover:underline">
                      {s.tracking_number}
                    </a>
                  ) : (
                    (s.tracking_number ?? "No tracking number yet")
                  )}
                </TableCell>
                <TableCell>{statusLabel(s.status)}</TableCell>
                <TableCell>{new Date(s.updated_at).toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Status timeline</h3>
      {!eventsAvailable ? (
        <InfoNote>
          The timeline could not be loaded right now, so no events are
          shown — none could be verified.
        </InfoNote>
      ) : events.length === 0 ? (
        <PageNote>
          No timeline events recorded for this order yet.
        </PageNote>
      ) : (
        <ol className="timeline">
          {events.map((e) => (
            <li key={e.id}>
              <b>{EVENT_LABELS[e.event_type] ?? e.event_type}</b>
              <span>{new Date(e.created_at).toLocaleString()}</span>
              {e.message && <p>{e.message}</p>}
            </li>
          ))}
        </ol>
      )}

      <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Returns</h3>
      {!returnsAvailable ? (
        <InfoNote>
          Filed returns could not be loaded right now. A request made
          now is saved as a local draft on this device (see below),
          not filed, until it can be verified.
        </InfoNote>
      ) : returns.length === 0 ? (
        <PageNote>No return has been requested for this order. If something arrives damaged, wrong, or missing, you can request a return below.</PageNote>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Requested</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {returns.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{new Date(r.requested_at).toLocaleDateString()}</TableCell>
                <TableCell>
                  {statusLabel(r.reason)}
                  {r.reason_detail ? ` — ${r.reason_detail}` : ""}
                </TableCell>
                <TableCell>{statusLabel(r.status)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <ReturnRequestForm
        orderId={order.id}
        orderNumber={order.order_number}
        signedIn={true}
      />
    </PageShell>
  );
}
