// NED SPEND — account orders list (server component).
//
// Reads the signed-in customer's orders from Supabase. No fake orders:
// when Supabase is not configured, or when the customer has no orders,
// the page says so. Checkout is not connected yet, so in practice this
// list is empty until milestone 9 lands — the page says that plainly
// instead of inventing an order.
//
// Styling: Tailwind utilities + shared ui components (PageShell, Table).

import Link from "next/link";
import { getSessionUser } from "../../../lib/supabase-server";
import { fetchCustomerOrders } from "../../../lib/order-queries";
import { formatCents } from "../../../lib/checkout-summary";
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

export function generateMetadata() {
  return siteMetadata({
    title: "Your orders",
    description: "Track your NED SPEND orders and request returns from your account.",
    path: "/account/orders",
    noindex: true,
  });
}

export default async function AccountOrdersPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <PageShell backHref="/" eyebrow="NED SPEND · ACCOUNT" title="Your orders">
        <PageNote>
          Sign in to see your orders. No account exists yet — account
          creation is a setup step.
        </PageNote>
        <p className="mt-4">
          <Link
            href="/auth/sign-in?next=/account/orders"
            className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-brand px-5 text-sm font-bold text-white no-underline shadow-primary transition-colors hover:bg-brand-deep"
          >
            Sign in
          </Link>
        </p>
      </PageShell>
    );
  }

  const orders = await fetchCustomerOrders(user.id);

  return (
    <PageShell backHref="/" eyebrow="NED SPEND · ACCOUNT" title="Your orders">
      <PageNote>Signed in as {user.email ?? user.id}.</PageNote>

      {orders === null ? (
        <InfoNote>
          Orders could not be loaded — Supabase is not configured in this
          build, or the orders table could not be read. No orders are
          shown because none could be verified.
        </InfoNote>
      ) : orders.length === 0 ? (
        <div className="py-11 text-center text-[#7c899c]">
          <p>
            <b>No orders yet.</b>
          </p>
          <p>
            Checkout is not connected yet (Stripe is still to come), so no
            order has ever been placed. When checkout opens, your orders
            and their tracking will appear here.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-brand px-5 text-sm font-bold text-white no-underline shadow-primary transition-colors hover:bg-brand-deep"
          >
            Continue shopping
          </Link>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Placed</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Total</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>{o.order_number}</TableCell>
                <TableCell>{new Date(o.created_at).toLocaleDateString()}</TableCell>
                <TableCell>{o.status.replaceAll("_", " ")}</TableCell>
                <TableCell>{formatCents(o.total_cents)}</TableCell>
                <TableCell>
                  <Link href={`/orders/${o.id}`} className="text-brand no-underline hover:underline">Track &amp; details →</Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </PageShell>
  );
}
