import "server-only";
// Server-only Stripe client + webhook idempotency. Secrets come from
// environment variables only — never code, never chat, never client.
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { stripeConfigStatus } from "./stripe-checkout";
import { decideTestRefund, type RefundRequest } from "./refund";

export function getStripe(): Stripe | null {
  if (!stripeConfigStatus(process.env).enabled) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY as string);
}
export function stripeTestEnabled(): boolean {
  return stripeConfigStatus(process.env).enabled;
}

/** Claim a webhook event id exactly once.
 *  Durable path: Supabase stripe_webhook_events (migration 0009).
 *  If service-role DB access is configured but the claim fails for a
 *  reason other than duplicate, return "unavailable" so the route
 *  answers 503 and Stripe retries — never process non-durably.
 *  In-memory fallback is test-only when no service key is configured. */
const seenInMemory = new Set<string>();
export type WebhookClaim = "claimed" | "duplicate" | "unavailable";
export async function claimWebhookEvent(eventId: string, eventType: string): Promise<WebhookClaim> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    const db = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { error } = await db.from("stripe_webhook_events").insert({
      provider_event_id: eventId, event_type: eventType, mode: "test", status: "claimed",
    });
    if (!error) return "claimed";
    if (error.code === "23505") return "duplicate";
    console.error("[NED SPEND] webhook idempotency DB claim failed:", error.message);
    return "unavailable";
  }
  if (seenInMemory.has(eventId)) return "duplicate";
  seenInMemory.add(eventId);
  return "claimed";
}

/** Mark a claimed event processed, or release it after handler failure
 *  so Stripe's retry can claim it again. Best-effort in memory mode. */
export async function finishWebhookEvent(eventId: string, ok: boolean): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    const db = createClient(url, serviceKey, { auth: { persistSession: false } });
    if (ok) {
      await db.from("stripe_webhook_events")
        .update({ status: "processed", processed_at: new Date().toISOString() })
        .eq("provider_event_id", eventId);
    } else {
      await db.from("stripe_webhook_events").delete().eq("provider_event_id", eventId);
    }
    return;
  }
  if (!ok) seenInMemory.delete(eventId);
}

/** Create a TEST refund only, after pure-rule approval checks. */
export async function createTestRefund(input: RefundRequest) {
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe test mode is not configured; refund refused.");
  const decision = decideTestRefund(input);
  if (!decision.allowed || !decision.idempotencyKey) {
    throw new Error(decision.errors.join(" "));
  }
  return stripe.refunds.create(
    {
      payment_intent: input.paymentIntentId,
      amount: input.amountCents,
      reason: "requested_by_customer",
      metadata: { source: "ned-spend-web", mode: "test", admin_approved: "true" },
    },
    { idempotencyKey: decision.idempotencyKey },
  );
}
