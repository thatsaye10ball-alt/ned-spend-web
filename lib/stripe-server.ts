import "server-only";
// Server-only Stripe client + webhook idempotency. Secrets come from
// environment variables only — never code, never chat, never client.
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { stripeConfigStatus } from "./stripe-checkout";

export function getStripe(): Stripe | null {
  if (!stripeConfigStatus(process.env).enabled) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY as string);
}
export function stripeTestEnabled(): boolean {
  return stripeConfigStatus(process.env).enabled;
}

/** Claim a webhook event id exactly once.
 *  Durable path: Supabase table stripe_webhook_events (migration 0009,
 *  unique provider_event_id) via SUPABASE_SERVICE_ROLE_KEY.
 *  Fallback (test only): in-memory set — resets on redeploy, so apply
 *  0009 + set the service-role env before relying on it. */
const seenInMemory = new Set<string>();
export async function claimWebhookEvent(eventId: string, eventType: string): Promise<"claimed" | "duplicate"> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    const db = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { error } = await db.from("stripe_webhook_events").insert({
      provider_event_id: eventId, event_type: eventType, mode: "test",
    });
    if (!error) return "claimed";
    if (error.code === "23505") return "duplicate"; // unique violation
    // Table missing / other DB error: fall through to in-memory so a
    // test webhook still answers, but log loudly for the owner.
    console.error("[NED SPEND] webhook idempotency DB claim failed:", error.message);
  }
  if (seenInMemory.has(eventId)) return "duplicate";
  seenInMemory.add(eventId);
  return "claimed";
}
