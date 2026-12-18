// NED SPEND: Ploy is the ONLY customer website/app.
// APIs live inside this Ploy site (/api/* server routes); the
// customer only ever sees Ploy pages. Only Stripe's hosted checkout is
// an external redirect, and Stripe returns to Ploy success/cancel.
// No secrets here: customer sign-in uses Supabase publishable key only
// (fetched from /api/public-config); access token lives in sessionStorage.

// Same-origin Ploy API routes (/api/* inside this site). No external backend.

/** Internal Ploy routes — the only links customers ever follow. */
export const siteLinks = {
  account: "/account",
  orders: "/account/orders",
  order: (id: string) => `/account/orders/${encodeURIComponent(id)}`,
  returns: "/account/orders",
  checkoutSuccess: "/checkout/success",
  checkoutCancel: "/checkout/cancel",
  support: "/support",
  shipping: "/support#shipping",
  returnsHelp: "/support#returns",
};

const TOKEN_KEY = "ned-spend-access-token";
export function getAccessToken(): string | null {
  try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
}
function setAccessToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch { /* private mode */ }
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

/** Start Stripe hosted checkout from Ploy cart. Slugs+quantities only;
 * backend re-prices and re-validates stock. Redirects only to Stripe. */
export async function startCheckout(lines: { slug: string; quantity: number }[]): Promise<void> {
  const items = lines
    .filter((l) => /^[a-z0-9][a-z0-9-]{0,79}$/.test(l.slug) && l.quantity > 0)
    .slice(0, 50)
    .map((l) => ({ slug: l.slug, quantity: Math.min(99, Math.floor(l.quantity)) }));
  if (!items.length) throw new Error("Your cart is empty.");
  const key = `ploy-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const data = await api<{ url: string }>("/api/checkout/session", {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ items }),
  });
  if (!data.url?.startsWith("https://checkout.stripe.com/")) {
    throw new Error("Secure checkout is unavailable right now. Nothing was charged.");
  }
  window.location.assign(data.url);
}

interface PublicConfig { supabaseUrl: string; supabasePublishableKey: string }
let configCache: PublicConfig | null = null;
async function publicConfig(): Promise<PublicConfig> {
  if (!configCache) configCache = await api<PublicConfig>("/api/public-config");
  return configCache;
}

/** Customer sign-in inside Ploy via Supabase Auth REST (publishable key). */
export async function signIn(email: string, password: string): Promise<void> {
  const cfg = await publicConfig();
  const res = await fetch(`${cfg.supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: cfg.supabasePublishableKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.msg || "Sign-in failed. Check your email and password.");
  }
  setAccessToken(data.access_token);
}
export async function signUp(email: string, password: string): Promise<string> {
  const cfg = await publicConfig();
  const res = await fetch(`${cfg.supabaseUrl}/auth/v1/signup`, {
    method: "POST",
    headers: { apikey: cfg.supabasePublishableKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_description || data.msg || "Sign-up failed. Please try again.");
  if (data.access_token) { setAccessToken(data.access_token); return "signed-in"; }
  return "confirm-email";
}
export function signOut() { setAccessToken(null); }
export function isSignedIn() { return Boolean(getAccessToken()); }

export interface OrderSummary {
  id: string; order_number: string; status: string; total_cents: number;
  currency: string; created_at: string;
}
export async function fetchOrders(): Promise<OrderSummary[]> {
  const data = await api<{ orders: OrderSummary[] }>("/api/orders");
  return data.orders ?? [];
}
export interface OrderDetail {
  order: OrderSummary & { subtotal_cents: number; shipping_cents: number; tax_cents: number };
  items: { id: string; quantity: number; unit_price_cents: number; products: { name: string; slug: string } | null }[];
  shipments: { carrier: string | null; tracking_number: string | null; tracking_url: string | null; status: string; updated_at: string }[];
  events: { id: string; event_type: string; message: string | null; created_at: string }[];
  returns: { id: string; reason: string; status: string; requested_at: string }[];
  tracking?: { hasTracking: boolean; carrier: string | null; trackingNumber: string | null; trackingUrl: string | null; shipmentStatus: string | null };
  timeline?: TimelineStage[];
}
export async function fetchOrder(id: string): Promise<OrderDetail> {
  return api<OrderDetail>(`/api/orders/${encodeURIComponent(id)}`);
}
export async function requestReturn(orderId: string, reason: string, reasonDetail: string) {
  return api("/api/returns", {
    method: "POST",
    body: JSON.stringify({ orderId, reason, reasonDetail }),
  });
}

export interface TimelineStage { id: string; label: string; state: "completed" | "current" | "upcoming"; message: string }
export interface AdminOrder {
  id: string; orderNumber: string; createdAt: string;
  paymentStatus: string | null; fulfillmentStatus: string | null; shippingStatus: string | null;
  totalCents: number; refundedCents: number; estimatedProfitCents: number | null;
  supplier: { name: string | null; status: string; reference: string | null; costCents: number | null } | null;
  tracking: { carrier: string | null; trackingNumber: string | null } | null;
  exception: { reason: string; details: string } | null;
  timeline: TimelineStage[];
}
export async function fetchAdminOrders(): Promise<AdminOrder[]> {
  const data = await api<{ orders: AdminOrder[] }>("/api/admin/orders");
  return data.orders ?? [];
}
export async function adminCjDiscover(target = 150) {
  return api<{ discovered: number; products: { pid: string; name: string; listedNum: number; sellPrice: unknown; image: string; category: string }[] }>(
    "/api/admin/suppliers/cj/import", { method: "POST", body: JSON.stringify({ discover: target, discoverOnly: true }) });
}
export async function adminCjImportPids(pids: string[], dryRun: boolean) {
  return api<{ dryRun: boolean; written: number; drafts: { pid: string; name: string; imageUrls: string[]; usStock: number; costCents: number | null; listedNum: number | null; blockers: string[] }[] }>(
    "/api/admin/suppliers/cj/import", { method: "POST", body: JSON.stringify({ pids, dryRun }) });
}
export async function adminPrintfulImport() {
  return api<{ dryRun: boolean; drafts?: unknown[] }>("/api/admin/suppliers/printful/import",
    { method: "POST", body: JSON.stringify({ dryRun: true }) });
}

/** Real Google login via Supabase Auth (provider enabled in Supabase dashboard). */
export async function signInWithGoogle(): Promise<void> {
  const cfg = await publicConfig();
  const redirect = `${window.location.origin}/account`;
  window.location.assign(`${cfg.supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirect)}`);
}
/** Capture access_token from Google redirect hash, store session. Returns true if captured. */
export function captureAuthRedirect(): boolean {
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const token = hash.get("access_token");
    if (!token) return false;
    setAccessToken(token);
    window.history.replaceState(null, "", window.location.pathname);
    return true;
  } catch { return false; }
}
