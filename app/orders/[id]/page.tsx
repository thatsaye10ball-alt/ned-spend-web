// NED SPEND — order detail + tracking timeline (server component).
//
// Shows one of the signed-in customer's own orders: items, shipments
// with tracking numbers, and the status timeline from order_events
// (migration 0007). No fake tracking numbers: a shipment with no
// tracking number says so, and a missing timeline says the timeline is
// unavailable until migration 0007 is applied — it never invents events.

import Link from "next/link";
import { getSessionUser } from "../../../lib/supabase-server";
import { fetchOrderDetail } from "../../../lib/order-queries";
import { formatCents } from "../../../lib/checkout-summary";
import ReturnRequestForm from "./ReturnRequestForm";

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
      <main className="admin-wrap">
        <p>
          <Link href="/account/orders">← Back to your orders</Link>
        </p>
        <span className="eyebrow blue">NED SPEND · ORDER</span>
        <h2>Order details</h2>
        <p className="admin-note">Sign in to see this order.</p>
        <Link
          className="primary"
          href={`/auth/sign-in?next=/orders/${params.id}`}
        >
          Sign in
        </Link>
      </main>
    );
  }

  const detail = await fetchOrderDetail(user.id, params.id);

  if (!detail) {
    return (
      <main className="admin-wrap">
        <p>
          <Link href="/account/orders">← Back to your orders</Link>
        </p>
        <span className="eyebrow blue">NED SPEND · ORDER</span>
        <h2>Order not found</h2>
        <p className="admin-note">
          This order does not exist, does not belong to your account, or
          could not be loaded. Orders are only shown to the customer who
          placed them.
        </p>
      </main>
    );
  }

  const { order, items, shipments, events, eventsAvailable, returns, returnsAvailable } =
    detail;

  return (
    <main className="admin-wrap">
      <p>
        <Link href="/account/orders">← Back to your orders</Link>
      </p>
      <span className="eyebrow blue">NED SPEND · ORDER {order.order_number}</span>
      <h2>Order {order.order_number}</h2>
      <p className="admin-note">
        Placed {new Date(order.created_at).toLocaleString()} · Status:{" "}
        <b>{order.status.replaceAll("_", " ")}</b>
        {order.shipping_city
          ? ` · Shipping to ${order.shipping_city}, ${order.shipping_state ?? ""} ${order.shipping_postal_code ?? ""}`
          : ""}
      </p>

      <h3>Items</h3>
      {items.length === 0 ? (
        <p className="admin-note">No items recorded for this order.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Unit price</th>
              <th>Line total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  {item.products ? (
                    <Link href={`/product/${item.products.slug}`}>
                      {item.products.name}
                    </Link>
                  ) : (
                    "Product"
                  )}
                </td>
                <td>{item.quantity}</td>
                <td>{formatCents(item.unit_price_cents)}</td>
                <td>{formatCents(item.unit_price_cents * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="admin-note">
        Subtotal {formatCents(order.subtotal_cents)} · Shipping{" "}
        {formatCents(order.shipping_cents)} · Tax{" "}
        {formatCents(order.tax_cents)} · <b>Total {formatCents(order.total_cents)}</b>
      </p>

      <h3>Shipments &amp; tracking</h3>
      {shipments.length === 0 ? (
        <p className="admin-note">
          No shipment yet — nothing has been sent to a carrier, so there
          is no tracking number to show.
        </p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Carrier</th>
              <th>Tracking</th>
              <th>Status</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {shipments.map((s) => (
              <tr key={s.id}>
                <td>{s.carrier ?? "—"}</td>
                <td>
                  {s.tracking_url && s.tracking_number ? (
                    <a href={s.tracking_url} target="_blank" rel="noreferrer">
                      {s.tracking_number}
                    </a>
                  ) : (
                    (s.tracking_number ?? "No tracking number yet")
                  )}
                </td>
                <td>{s.status.replaceAll("_", " ")}</td>
                <td>{new Date(s.updated_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Status timeline</h3>
      {!eventsAvailable ? (
        <p className="section-note">
          The timeline is unavailable until migration 0007
          (supabase/migrations/0007_tracking_returns_audit.sql) is applied
          to the live database — the order_events table does not exist yet.
          No events are shown because none could be verified.
        </p>
      ) : events.length === 0 ? (
        <p className="admin-note">
          No timeline events recorded for this order yet.
        </p>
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

      <h3>Returns</h3>
      {!returnsAvailable ? (
        <p className="section-note">
          Filed returns cannot be listed yet — the returns table from
          migration 0007 is not applied to the live database. A request
          made now is saved as a local draft on this device (see below),
          not filed.
        </p>
      ) : returns.length === 0 ? (
        <p className="admin-note">No returns requested for this order.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Requested</th>
              <th>Reason</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {returns.map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.requested_at).toLocaleDateString()}</td>
                <td>
                  {r.reason.replaceAll("_", " ")}
                  {r.reason_detail ? ` — ${r.reason_detail}` : ""}
                </td>
                <td>{r.status.replaceAll("_", " ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <ReturnRequestForm
        orderId={order.id}
        orderNumber={order.order_number}
        signedIn={true}
      />
    </main>
  );
}
