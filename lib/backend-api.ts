// NED SPEND backend API helpers for the Ploy front end (2026-12-11).
// Ploy is the main storefront (free plan); this Next.js app is the
// backend engine behind it: catalog, Stripe test checkout, orders,
// package tracking, returns, admin. No secrets ever go to Ploy —
// Ploy only calls these public/authenticated JSON endpoints.
//
// CORS: only Ploy origins (ploy.ai + *.ploy.ai) plus any exact origins
// the owner lists in PLOY_FRONT_ORIGINS (comma-separated, server env).
// Authenticated endpoints still require the Supabase session cookie /
// bearer token and RLS; CORS is not authentication.

export function allowedFrontOrigin(
  origin: string | null,
  envOrigins: string | undefined = process.env.PLOY_FRONT_ORIGINS,
): string | null {
  if (!origin) return null;
  let url: URL;
  try { url = new URL(origin); } catch { return null; }
  if (url.protocol !== "https:" && url.hostname !== "localhost") return null;
  if (url.hostname === "ploy.ai" || url.hostname.endsWith(".ploy.ai")) return origin;
  // The NED SPEND Ploy site's own published origin (exact host only —
  // never all of *.ploy.build, which would credential any Ploy tenant).
  if (url.hostname === "my-site-1e23c710.ploy.build" || url.hostname === "nedspend689.ploy.build") return origin;
  const extra = (envOrigins ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return extra.includes(origin) ? origin : null;
}

export function corsHeaders(req: Request): Record<string, string> {
  const origin = allowedFrontOrigin(req.headers.get("origin"));
  if (!origin) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Idempotency-Key",
    Vary: "Origin",
  };
}

export interface PublicProduct {
  slug: string; name: string; category: string;
  priceCents: number; compareAtCents: number;
  blurb: string; contents: string[];
  images: string[]; imageAltTexts?: string[];
  availability: "confirmed" | "checking";
  availableStock: number | null;
  deliveryDaysMin: number; deliveryDaysMax: number;
}

/** Shape a merged catalog product for Ploy. Supplier cost/name/margin
 *  are never included; unconfirmed stock is labelled, never faked. */
export function toPublicProduct(p: {
  slug: string; name: string; category: string; price: number;
  compareAtPrice: number; blurb: string; contents: string[];
  images?: string[]; imageAltTexts?: string[];
  availableStock: number; stockConfirmed?: boolean;
  deliveryDaysMin: number; deliveryDaysMax: number;
}): PublicProduct {
  const confirmed = p.stockConfirmed === true && p.availableStock > 0;
  return {
    slug: p.slug, name: p.name, category: p.category,
    priceCents: Math.round(p.price * 100),
    compareAtCents: Math.round(p.compareAtPrice * 100),
    blurb: p.blurb, contents: p.contents,
    images: p.images ?? [], imageAltTexts: p.imageAltTexts,
    availability: confirmed ? "confirmed" : "checking",
    availableStock: confirmed ? p.availableStock : null,
    deliveryDaysMin: p.deliveryDaysMin, deliveryDaysMax: p.deliveryDaysMax,
  };
}

/** Package-tracking summary for an order: latest shipment wins,
 *  tracking URL only when https (safeTrackingUrl applied by caller). */
export function trackingSummary(shipments: {
  carrier: string | null; tracking_number: string | null;
  tracking_url: string | null; status: string; updated_at: string;
}[]) {
  const latest = shipments[0] ?? null;
  return {
    hasTracking: Boolean(latest?.tracking_number),
    carrier: latest?.carrier ?? null,
    trackingNumber: latest?.tracking_number ?? null,
    trackingUrl: latest?.tracking_url ?? null,
    shipmentStatus: latest?.status ?? null,
    updatedAt: latest?.updated_at ?? null,
    shipments,
  };
}

/** Stripe success/cancel must return to the one customer website (Ploy),
 * never to a customer-facing backend page. Prefer the validated Ploy
 * Origin that started checkout; otherwise PLOY_FRONT_URL env. */
export function ployReturnOrigin(req: Request, env: Record<string,string|undefined> = process.env): string | null {
  const fromOrigin = allowedFrontOrigin(req.headers.get("origin"), env.PLOY_FRONT_ORIGINS);
  if (fromOrigin) return fromOrigin;
  const configured = env.PLOY_FRONT_URL?.replace(/\/$/, "");
  if (configured && allowedFrontOrigin(configured, env.PLOY_FRONT_ORIGINS)) return configured;
  return null;
}
