// NED SPEND — CJ Dropshipping API 2.0 adapter (server/admin only).
// CJ ticket T202612120129242671 (replied 2026-12-11) permits resale and
// use of API-retrieved images/descriptions/data on the paid site, with
// per-product brand/trademark/portrait checks. Env NAMES only here:
// CJ_API_KEY is exchanged for a CJ-Access-Token server-side and never
// reaches Ploy/browser/chat. Freight is quoted real-time per order and
// never cached (CJ instruction). Order creation is DRAFT-ONLY in this
// build: buildCjOrderDraft never calls CJ and never buys; auto-buy
// stays OFF until test order + reconciliation + refunds + owner enable.
import { computeRetailPrice } from "./smart-pricing";

export const CJ_API_BASE = "https://developers.cjdropshipping.com/api2.0/v1";
export const CJ_ENV_VARS = ["CJ_API_KEY"] as const;

export function cjConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.CJ_API_KEY?.trim());
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
export const dollarsToCents = (v: unknown): number | null => {
  const n = num(v);
  return n === null || n < 0 ? null : Math.round(n * 100);
};
const httpsImages = (values: unknown[]): string[] =>
  [...new Set(values.map(str).filter((u): u is string => Boolean(u?.startsWith("https://"))))];

export interface CjVariant {
  vid: string | null; sku: string | null; name: string | null;
  imageUrl: string | null; costCents: number | null; weightGrams: number | null;
}
export interface CjProductDraft {
  status: "draft"; supplier: "CJdropshipping";
  pid: string | null; sku: string | null; name: string;
  description: string | null; category: string | null;
  imageUrls: string[]; variants: CjVariant[];
  costCents: number | null; listedNum: number | null;
  warehouseInventoryNum: number | null;
  photoPermissionConfirmed: true; resalePermissionConfirmed: true;
  blockers: string[];
}

/** Normalize CJ product/query or listV2 row. Unknown stays null. */
export function normalizeCjProduct(raw: unknown): CjProductDraft {
  const r = obj(raw);
  const variants = arr(r.variants).map((v) => {
    const x = obj(v);
    return {
      vid: str(x.vid), sku: str(x.variantSku), name: str(x.variantNameEn),
      imageUrl: httpsImages([x.variantImage])[0] ?? null,
      costCents: dollarsToCents(x.variantSellPrice),
      weightGrams: num(x.variantWeight),
    };
  });
  const imageUrls = httpsImages([r.bigImage, ...arr(r.productImageSet), ...variants.map((v) => v.imageUrl)]);
  const costCents = variants.map((v) => v.costCents).filter((c): c is number => c !== null)
    .sort((a, b) => a - b)[0] ?? dollarsToCents(r.sellPrice ?? r.nowPrice);
  const blockers = [
    "admin approval required",
    "per-product brand/trademark/portrait check required",
    "real-time CJ freight quote required before publish (never cached)",
    "fresh US-variant stock required before publish/checkout",
  ];
  if (!str(r.pid ?? r.id)) blockers.push("CJ pid missing");
  if (imageUrls.length === 0) blockers.push("authorized CJ image missing");
  if (costCents === null) blockers.push("CJ cost unknown");
  return {
    status: "draft", supplier: "CJdropshipping",
    pid: str(r.pid ?? r.id), sku: str(r.productSku ?? r.sku),
    name: str(r.productNameEn ?? r.nameEn ?? r.name) ?? "Untitled CJ product",
    description: str(r.description), category: str(r.categoryName ?? r.threeCategoryName ?? r.oneCategoryName),
    imageUrls, variants, costCents,
    listedNum: num(r.listedNum), warehouseInventoryNum: num(r.warehouseInventoryNum),
    photoPermissionConfirmed: true, resalePermissionConfirmed: true, blockers,
  };
}

export interface CjStock { vid: string | null; countryCode: string | null; totalInventory: number | null; cjInventory: number | null; verifiedWarehouse: boolean | null }
/** Normalize stock/getInventoryByPid. US stock is the publish gate. */
export function normalizeCjInventory(raw: unknown): { rows: CjStock[]; usStock: number; stockState: "confirmed" | "checking" } {
  const rows: CjStock[] = [];
  for (const v of arr(obj(raw).variantInventories ?? raw)) {
    const x = obj(v);
    for (const inv of arr(x.inventory)) {
      const i = obj(inv);
      rows.push({
        vid: str(x.vid), countryCode: str(i.countryCode),
        totalInventory: num(i.totalInventory), cjInventory: num(i.cjInventory),
        verifiedWarehouse: typeof i.verifiedWarehouse === "boolean" ? i.verifiedWarehouse : null,
      });
    }
  }
  const usStock = rows.filter((r) => r.countryCode === "US")
    .reduce((s, r) => s + Math.max(0, r.totalInventory ?? 0), 0);
  return { rows, usStock, stockState: usStock > 0 ? "confirmed" : "checking" };
}

export interface CjFreightOption { logisticName: string | null; shippingCents: number | null; deliveryDaysMin: number | null; deliveryDaysMax: number | null }
export function normalizeCjFreight(raw: unknown): CjFreightOption[] {
  return arr(raw).map((v) => {
    const x = obj(v);
    const days = str(x.logisticAging ?? x.deliveryTime ?? "");
    const m = days?.match(/(\d+)\s*[-~]\s*(\d+)/);
    return {
      logisticName: str(x.logisticName),
      shippingCents: dollarsToCents(x.logisticPrice ?? x.freight ?? x.price),
      deliveryDaysMin: m ? Number(m[1]) : num(x.deliveryDaysMin),
      deliveryDaysMax: m ? Number(m[2]) : num(x.deliveryDaysMax),
    };
  }).filter((o) => o.shippingCents !== null)
    .sort((a, b) => (a.shippingCents ?? 0) - (b.shippingCents ?? 0));
}

/** Suggested retail only when cost + real-time freight are both known. */
export function cjSuggestedRetailCents(costCents: number | null, freightCents: number | null): number | null {
  if (costCents === null || freightCents === null) return null;
  return computeRetailPrice({ costCents, shippingCents: freightCents }).priceCents;
}

export function normalizeCjTracking(raw: unknown) {
  const r = obj(raw);
  const events = arr(r.trackingEvents ?? r.events ?? r.list).map((e) => {
    const x = obj(e);
    return { status: str(x.status ?? x.trackStatus), message: str(x.message ?? x.description), at: str(x.time ?? x.createTime) };
  });
  return {
    trackingNumber: str(r.trackNumber ?? r.trackingNumber),
    carrier: str(r.logisticName ?? r.carrier),
    status: str(r.status ?? r.trackStatus) ?? "unknown",
    events, guessed: false as const,
  };
}

export interface CjOrderDraftInput {
  orderId: string; paymentVerified: boolean; adminApproved: boolean;
  logisticName: string | null;
  items: { vid: string; quantity: number }[];
}
/** Manual-approval draft only. This NEVER places a CJ order. */
export function buildCjOrderDraft(input: CjOrderDraftInput) {
  const errors: string[] = [];
  if (!input.paymentVerified) errors.push("payment not verified");
  if (!input.adminApproved) errors.push("admin approval required");
  if (!input.logisticName) errors.push("real-time freight logisticName required");
  if (!input.items.length || input.items.some((i) => !i.vid || !Number.isInteger(i.quantity) || i.quantity < 1))
    errors.push("valid CJ variant items required");
  return {
    orderId: input.orderId, supplier: "CJdropshipping" as const,
    action: errors.length ? "held" as const : "awaiting_admin_approval" as const,
    errors, supplierOrderPlaced: false as const, autoBuy: false as const,
    payload: errors.length ? null : {
      orderNumber: input.orderId, logisticName: input.logisticName,
      products: input.items.map((i) => ({ vid: i.vid, quantity: i.quantity })),
      payType: 3, // unpaid/manual if owner later approves real creation
    },
  };
}

type FetchFn = typeof fetch;
/** Server client: read + freight + tracking only. No order placement. */
export class CjApiClient {
  private token: string | null = null;
  constructor(private apiKey: string, private fetchFn: FetchFn = fetch, private base = CJ_API_BASE) {}
  static fromEnv(env: Record<string, string | undefined> = process.env): CjApiClient | null {
    return env.CJ_API_KEY?.trim() ? new CjApiClient(env.CJ_API_KEY.trim()) : null;
  }
  private async accessToken(): Promise<string> {
    if (this.token) return this.token;
    const res = await this.fetchFn(`${this.base}/authentication/getAccessToken`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: this.apiKey }),
    });
    const body = obj(await res.json().catch(() => ({})));
    const token = str(obj(body.data).accessToken);
    if (!res.ok || body.success === false || !token) throw new Error("CJ authentication failed");
    this.token = token;
    return token;
  }
  private async call(path: string, init: RequestInit = {}): Promise<unknown> {
    const token = await this.accessToken();
    const res = await this.fetchFn(`${this.base}${path}`, {
      ...init, headers: { "Content-Type": "application/json", "CJ-Access-Token": token, ...(init.headers ?? {}) },
    });
    const body = obj(await res.json().catch(() => ({})));
    if (!res.ok || body.success === false) throw new Error(`CJ API error: ${str(body.message) ?? res.status}`);
    return body.data;
  }
  async listProducts(params: { keyWord?: string; categoryId?: string; page?: number; size?: number; countryCode?: string }) {
    const q = new URLSearchParams();
    if (params.keyWord) q.set("keyWord", params.keyWord);
    if (params.categoryId) q.set("categoryId", params.categoryId);
    q.set("page", String(Math.min(1000, Math.max(1, params.page ?? 1))));
    q.set("size", String(Math.min(100, Math.max(1, params.size ?? 20))));
    if (params.countryCode) q.set("countryCode", params.countryCode);
    return this.call(`/product/listV2?${q}`);
  }
  async product(pid: string) { return normalizeCjProduct(await this.call(`/product/query?pid=${encodeURIComponent(pid)}`)); }
  async inventory(pid: string) { return normalizeCjInventory(await this.call(`/product/stock/getInventoryByPid?pid=${encodeURIComponent(pid)}`)); }
  async freight(input: { startCountryCode: string; endCountryCode: string; products: { vid: string; quantity: number }[] }) {
    // Real-time per order; caller must not cache this quote.
    return normalizeCjFreight(await this.call(`/logistic/freightCalculate`, { method: "POST", body: JSON.stringify(input) }));
  }
  async tracking(trackNumber: string) {
    return normalizeCjTracking(await this.call(`/logistic/trackInfo?trackNumber=${encodeURIComponent(trackNumber)}`));
  }
}
