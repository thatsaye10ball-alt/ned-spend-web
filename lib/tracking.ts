// NED SPEND — tracking engine (Batch 7, pure functions, no network).
//
// What this does:
//   1. Validates a carrier tracking number against a loose format
//      pattern for that carrier (UPS / FedEx / USPS / DHL). A number
//      that does not match is rejected with a reason — it is never
//      stored as if it were real tracking.
//   2. Maps a carrier's raw status text to one of our order statuses:
//      label_created / in_transit / out_for_delivery / delivered /
//      exception. Unknown text maps to "unknown", never guessed.
//   3. Parses tracking updates from a plain object or from CSV rows
//      (carrier, tracking_number, status, timestamp, location,
//      order_id), rejecting invalid rows with reasons.
//
// NO live carrier API calls: a real integration (UPS/FedEx/USPS/DHL
// APIs) is a later step that needs carrier accounts. Until then,
// tracking updates come from a supplier feed or a manual import, and
// the order pages show the order_events timeline instead.

import { parseCsv } from "./feed-import";

export type Carrier = "ups" | "fedex" | "usps" | "dhl";

export type TrackingStatus =
  | "label_created"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "exception"
  | "unknown";

export interface TrackingUpdate {
  orderId: string;
  carrier: Carrier;
  trackingNumber: string;
  /** Our mapped status. */
  status: TrackingStatus;
  /** The carrier's own status text, kept verbatim. */
  rawStatus: string;
  /** ISO timestamp of the carrier event. */
  timestamp: string;
  location?: string;
}

/** Loose, well-known format patterns. They catch typos and wrong-carrier numbers, not fraud. */
const TRACKING_PATTERNS: Record<Carrier, RegExp[]> = {
  // 1Z + 16 alphanumerics (18 characters total).
  ups: [/^1Z[0-9A-Z]{16}$/i],
  // 12, 15 or 20 digits; or a 34-character door-tag code starting with DT.
  fedex: [/^\d{12}$/, /^\d{15}$/, /^\d{20}$/, /^DT\d{12}$/i],
  // 20 or 22 digits, or a 13-character international code (2 letters + 9 digits + 2 letters).
  usps: [/^\d{20}$/, /^\d{22}$/, /^[A-Z]{2}\d{9}[A-Z]{2}$/i],
  // 10 digits (Express) or a 16-character waybill starting with JJD.
  dhl: [/^\d{10}$/, /^JJD\d{13}$/i],
};

const CARRIER_LABELS: Record<Carrier, string> = {
  ups: "UPS",
  fedex: "FedEx",
  usps: "USPS",
  dhl: "DHL",
};

export function isKnownCarrier(value: string): value is Carrier {
  return value === "ups" || value === "fedex" || value === "usps" || value === "dhl";
}

/** Only https tracking links are rendered; stored supplier data must
 *  never become a javascript:/data:/plain-http link on an order page. */
export function safeTrackingUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch { return null; }
}

export function normalizeTrackingNumber(value: string): string {
  return value.trim().toUpperCase().replace(/[\s-]/g, "");
}

export interface TrackingNumberCheck {
  valid: boolean;
  reason?: string;
}

export function validateTrackingNumber(carrier: Carrier, trackingNumber: string): TrackingNumberCheck {
  const cleaned = normalizeTrackingNumber(trackingNumber);
  if (!cleaned) return { valid: false, reason: "Tracking number is empty." };
  const matches = TRACKING_PATTERNS[carrier].some((pattern) => pattern.test(cleaned));
  if (!matches) {
    return {
      valid: false,
      reason: `"${trackingNumber}" does not match a ${CARRIER_LABELS[carrier]} tracking-number format.`,
    };
  }
  return { valid: true };
}

/**
 * Map a carrier's raw status text to our order status. Keyword
 * matching, most specific first; anything unrecognised is "unknown".
 */
export function mapCarrierStatus(rawStatus: string): TrackingStatus {
  const text = rawStatus.trim().toLowerCase();
  if (!text) return "unknown";
  if (text.includes("delivered")) return "delivered";
  if (text.includes("out for delivery")) return "out_for_delivery";
  if (
    text.includes("exception") ||
    text.includes("delivery attempted") ||
    text.includes("attempted delivery") ||
    text.includes("held") ||
    text.includes("delayed")
  ) {
    return "exception";
  }
  if (
    text.includes("label created") ||
    text.includes("shipment information received") ||
    text.includes("pre-shipment") ||
    text.includes("manifest") ||
    text.includes("label printed")
  ) {
    return "label_created";
  }
  if (
    text.includes("in transit") ||
    text.includes("in-transit") ||
    text.includes("departed") ||
    text.includes("arrived") ||
    text.includes("in transit") ||
    text.includes("picked up") ||
    text.includes("on its way") ||
    text.includes("shipped")
  ) {
    return "in_transit";
  }
  return "unknown";
}

/** The order status a tracking status drives on the order timeline. */
export function trackingStatusToOrderStatus(status: TrackingStatus): string {
  switch (status) {
    case "label_created":
      return "label_created";
    case "in_transit":
      return "shipped";
    case "out_for_delivery":
      return "out_for_delivery";
    case "delivered":
      return "delivered";
    case "exception":
      return "delivery_exception";
    case "unknown":
      return "tracking_unknown";
  }
}

export type TrackingParseResult =
  | { ok: true; update: TrackingUpdate }
  | { ok: false; errors: string[] };

/**
 * Parse and validate one tracking update from a plain object
 * (a supplier feed row, a webhook body, or a manual entry).
 * Never throws on bad input — it returns the reasons instead.
 */
export function parseTrackingUpdate(row: unknown): TrackingParseResult {
  const errors: string[] = [];
  if (typeof row !== "object" || row === null || Array.isArray(row)) {
    return { ok: false, errors: ["Tracking update must be an object."] };
  }
  const r = row as Record<string, unknown>;

  const orderId = typeof r.order_id === "string" ? r.order_id.trim() : "";
  if (!orderId) errors.push("order_id is required.");

  const carrierRaw = typeof r.carrier === "string" ? r.carrier.trim().toLowerCase() : "";
  if (!isKnownCarrier(carrierRaw)) {
    errors.push(`carrier must be one of ups, fedex, usps, dhl — got "${r.carrier ?? ""}".`);
  }

  const trackingNumber = typeof r.tracking_number === "string" ? r.tracking_number.trim() : "";
  if (!trackingNumber) {
    errors.push("tracking_number is required.");
  } else if (isKnownCarrier(carrierRaw)) {
    const check = validateTrackingNumber(carrierRaw, trackingNumber);
    if (!check.valid && check.reason) errors.push(check.reason);
  }

  const rawStatus = typeof r.status === "string" ? r.status.trim() : "";
  if (!rawStatus) errors.push("status is required.");

  const timestampRaw = typeof r.timestamp === "string" ? r.timestamp.trim() : "";
  if (!timestampRaw) {
    errors.push("timestamp is required.");
  } else if (Number.isNaN(Date.parse(timestampRaw))) {
    errors.push(`timestamp "${timestampRaw}" is not a valid date.`);
  }

  const location =
    typeof r.location === "string" && r.location.trim() ? r.location.trim() : undefined;

  if (errors.length > 0) return { ok: false, errors };
  const carrier = carrierRaw as Carrier;
  return {
    ok: true,
    update: {
      orderId,
      carrier,
      trackingNumber: normalizeTrackingNumber(trackingNumber),
      status: mapCarrierStatus(rawStatus),
      rawStatus,
      timestamp: new Date(timestampRaw).toISOString(),
      location,
    },
  };
}

export interface TrackingCsvReport {
  totalRows: number;
  valid: TrackingUpdate[];
  rejected: { row: number; errors: string[] }[];
}

/**
 * Parse a CSV of tracking updates. Expected header:
 * order_id,carrier,tracking_number,status,timestamp,location
 * (location optional). Rows are numbered from 1 after the header.
 */
export function parseTrackingCsv(text: string): TrackingCsvReport {
  const rows = parseCsv(text);
  const rejected: { row: number; errors: string[] }[] = [];
  const valid: TrackingUpdate[] = [];
  if (rows.length === 0) return { totalRows: 0, valid, rejected };
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (name: string): number => header.indexOf(name);
  const required = ["order_id", "carrier", "tracking_number", "status", "timestamp"];
  const missing = required.filter((name) => idx(name) === -1);
  if (missing.length > 0) {
    return {
      totalRows: 0,
      valid,
      rejected: [{ row: 0, errors: [`Missing header column(s): ${missing.join(", ")}.`] }],
    };
  }
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length === 1 && row[0].trim() === "") continue;
    const result = parseTrackingUpdate({
      order_id: row[idx("order_id")],
      carrier: row[idx("carrier")],
      tracking_number: row[idx("tracking_number")],
      status: row[idx("status")],
      timestamp: row[idx("timestamp")],
      location: idx("location") === -1 ? undefined : row[idx("location")],
    });
    if (result.ok) valid.push(result.update);
    else rejected.push({ row: i, errors: result.errors });
  }
  return { totalRows: rows.length - 1, valid, rejected };
}
