// NED SPEND — account orders list (server component).
//
// Reads the signed-in customer's orders from Supabase. No fake orders:
// when Supabase is not configured, or when the customer has no orders,
// the page says so. Checkout is not connected yet, so in practice this
// list is empty until milestone 9 lands — the page says that plainly
// instead of inventing an order.

import Link from "next/link";
import { getSessionUser } from "../../../lib/supabase-server";
import { fetchCustomerOrders } from "../../../lib/order-queries";
import { formatCents } from "../../../lib/checkout-summary";

export default async function AccountOrdersPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <main className="admin-wrap">
        <p>
          <Link href="/">← Back to storefront</Link>
        </p>
        <span className="eyebrow blue">NED SPEND · ACCOUNT</span>
        <h2>Your orders</h2>
        <p className="admin-note">
          Sign in to see your orders. No account exists yet — account
          creation is a setup step.
        </p>
        <Link className="primary" href="/auth/sign-in?next=/account/orders">
          Sign in
        </Link>
      </main>
    );
  }

  const orders = await fetchCustomerOrders(user.id);

  return (
    <main className="admin-wrap">
      <p>
        <Link href="/">← Back to storefront</Link>
      </p>
      <span className="eyebrow blue">NED SPEND · ACCOUNT</span>
      <h2>Your orders</h2>
      <p className="admin-note">Signed in as {user.email ?? user.id}.</p>

      {orders === null ? (
        <p className="section-note">
          Orders could not be loaded — Supabase is not configured in this
          build, or the orders table could not be read. No orders are
          shown because none could be verified.
        </p>
      ) : orders.length === 0 ? (
        <div className="empty">
          <p>
            <b>No orders yet.</b>
          </p>
          <p>
            Checkout is not connected yet (Stripe is still to come), so no
            order has ever been placed. When checkout opens, your orders
            and their tracking will appear here.
          </p>
          <Link href="/" className="primary">
            Continue shopping
          </Link>
        </div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Placed</th>
              <th>Status</th>
              <th>Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.order_number}</td>
                <td>{new Date(o.created_at).toLocaleDateString()}</td>
                <td>{o.status.replaceAll("_", " ")}</td>
                <td>{formatCents(o.total_cents)}</td>
                <td>
                  <Link href={`/orders/${o.id}`}>Track &amp; details →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
