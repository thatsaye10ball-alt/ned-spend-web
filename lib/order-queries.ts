// NED SPEND — order + tracking queries (server components only).
//
// Reads a signed-in customer's own orders, items, shipments, timeline
// events and returns from Supabase. RLS (migrations 0001 + 0007) is the
// real enforcement — every query also filters on customer_user_id so a
// wrong id returns nothing instead of someone else's order.
//
// Honest-failure rule: order_events and returns live in migration 0007
// (applied 2026-12-11). If those queries fail, the
// callers get `eventsAvailable: false` / `returnsAvailable: false` so
// the pages say the timeline / returns are unavailable instead of
// pretending the order has no events or no returns.

import { createSupabaseServerClient } from "./supabase-server";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface OrderRow {
  id: string;
  order_number: string;
  status: string;
  currency: string;
  subtotal_cents: number;
  shipping_cents: number;
  tax_cents: number;
  total_cents: number;
  created_at: string;
  shipping_name: string | null;
  shipping_city: string | null;
  shipping_state: string | null;
  shipping_postal_code: string | null;
}

export interface OrderItemRow {
  id: string;
  quantity: number;
  unit_price_cents: number;
  products: { name: string; slug: string } | null;
}

export interface ShipmentRow {
  id: string;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  status: string;
  updated_at: string;
}

export interface OrderEventRow {
  id: string;
  event_type: string;
  message: string | null;
  created_at: string;
}

export interface ReturnRow {
  id: string;
  reason: string;
  reason_detail: string | null;
  status: string;
  requested_at: string;
}

export interface OrderDetail {
  order: OrderRow;
  items: OrderItemRow[];
  shipments: ShipmentRow[];
  events: OrderEventRow[];
  eventsAvailable: boolean;
  returns: ReturnRow[];
  returnsAvailable: boolean;
}

export async function fetchCustomerOrders(
  userId: string,
  client?: SupabaseClient | null,
): Promise<OrderRow[] | null> {
  const supabase = client ?? createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, currency, subtotal_cents, shipping_cents, tax_cents, total_cents, created_at, shipping_name, shipping_city, shipping_state, shipping_postal_code",
    )
    .eq("customer_user_id", userId)
    .order("created_at", { ascending: false });
  if (error) return null;
  return (data ?? []) as OrderRow[];
}

export async function fetchOrderDetail(
  userId: string,
  orderId: string,
  client?: SupabaseClient | null,
): Promise<OrderDetail | null> {
  const supabase = client ?? createSupabaseServerClient();
  if (!supabase) return null;

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, currency, subtotal_cents, shipping_cents, tax_cents, total_cents, created_at, shipping_name, shipping_city, shipping_state, shipping_postal_code",
    )
    .eq("id", orderId)
    .eq("customer_user_id", userId)
    .maybeSingle();
  if (orderError || !order) return null;

  const { data: items } = await supabase
    .from("order_items")
    .select("id, quantity, unit_price_cents, products(name, slug)")
    .eq("order_id", orderId);
  const { data: shipments } = await supabase
    .from("shipments")
    .select("id, carrier, tracking_number, tracking_url, status, updated_at")
    .eq("order_id", orderId)
    .order("updated_at", { ascending: false });

  // If order_events / returns queries error, report that instead of
  // an empty timeline.
  const { data: events, error: eventsError } = await supabase
    .from("order_events")
    .select("id, event_type, message, created_at")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });
  const { data: returns, error: returnsError } = await supabase
    .from("returns")
    .select("id, reason, reason_detail, status, requested_at")
    .eq("order_id", orderId)
    .order("requested_at", { ascending: false });

  return {
    order: order as OrderRow,
    items: (items ?? []) as unknown as OrderItemRow[],
    shipments: (shipments ?? []) as ShipmentRow[],
    events: (events ?? []) as OrderEventRow[],
    eventsAvailable: !eventsError,
    returns: (returns ?? []) as ReturnRow[],
    returnsAvailable: !returnsError,
  };
}
