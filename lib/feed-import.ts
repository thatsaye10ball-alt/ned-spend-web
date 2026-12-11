// NED SPEND — product importer (pure functions, no DB, no network).
//
// Used by scripts/import-products.ts. The importer takes a supplier-
// authorized feed (CSV) and maps each row onto an existing NED SPEND
// product by product_slug. It NEVER creates a product from a feed row
// and NEVER overwrites a working product with a bad row:
//   * Every row is validated first. A bad row is rejected with a
//     reason and skipped — the other rows still import.
//   * A row whose product_slug does not exist in the catalog is
//     rejected ("unknown product") — the importer never invents a
//     product or a supplier from a feed row.
//   * Rows are classified insert vs update against the existing
//     supplier_products keys the caller passes in, so the report can
//     say exactly what would change before anything is written.
//   * The script runs dry-run by default; live mode needs explicit
//     --live plus service-role credentials, and writes through the
//     same upsert path as the sync worker (scripts/sync-suppliers.ts).
//
// Expected CSV columns (header row required):
//   product_slug, supplier_name, supplier_sku, cost_cents, shipping_cents,
//   delivery_days_min, delivery_days_max, stock_quantity
// Optional: reliability_score (50), cancellation_rate (0),
//   is_approved (false), supplier_product_id (empty),
//   warehouse (""), retail_price_cents (empty) — candidate-intake
//   fields from lib/supplier-candidates.ts; retail is the proposed
//   selling price, re-checked by smart pricing before publish.

export interface FeedRow {
  line: number;
  productSlug: string;
  supplierName: string;
  supplierSku: string;
  costCents: number;
  shippingCents: number;
  deliveryDaysMin: number | null;
  deliveryDaysMax: number | null;
  stockQuantity: number;
  reliabilityScore: number;
  cancellationRate: number;
  isApproved: boolean;
  supplierProductId: string;
  /** Warehouse location as shown by the supplier, e.g. "US Warehouse". */
  warehouse: string;
  /** Proposed retail price in cents, or null when not supplied. */
  retailPriceCents: number | null;
}

export interface RejectedRow {
  line: number;
  reason: string;
}

export type ImportAction = "insert" | "update";

export interface MappedRow extends FeedRow {
  action: ImportAction;
  productName: string;
}

export interface ImportReport {
  totalRows: number;
  valid: MappedRow[];
  rejected: RejectedRow[];
  inserted: number;
  updated: number;
}

/** Minimal CSV parser: handles quoted fields and commas inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function parseNonNegativeInt(value: string, field: string, line: number): number {
  if (!/^\d+$/.test(value.trim())) {
    throw new Error(`line ${line}: ${field} must be a non-negative integer, got "${value}"`);
  }
  return Number.parseInt(value.trim(), 10);
}

function parseOptionalInt(value: string, field: string, line: number): number | null {
  if (value.trim() === "") return null;
  return parseNonNegativeInt(value, field, line);
}

export function validateFeedRow(cells: Record<string, string>, line: number): FeedRow {
  const required = [
    "product_slug",
    "supplier_name",
    "supplier_sku",
    "cost_cents",
    "shipping_cents",
    "delivery_days_min",
    "delivery_days_max",
    "stock_quantity",
  ];
  for (const key of required) {
    if ((cells[key] ?? "").trim() === "") {
      throw new Error(`line ${line}: missing required field ${key}`);
    }
  }
  const deliveryMin = parseOptionalInt(cells.delivery_days_min, "delivery_days_min", line);
  const deliveryMax = parseOptionalInt(cells.delivery_days_max, "delivery_days_max", line);
  if (deliveryMin !== null && deliveryMax !== null && deliveryMax < deliveryMin) {
    throw new Error(
      `line ${line}: delivery_days_max (${deliveryMax}) < delivery_days_min (${deliveryMin})`,
    );
  }
  const reliability = cells.reliability_score?.trim() === "" ? 50 : Number(cells.reliability_score);
  if (!Number.isFinite(reliability) || reliability < 0 || reliability > 100) {
    throw new Error(`line ${line}: reliability_score must be 0–100, got "${cells.reliability_score}"`);
  }
  const cancellation = cells.cancellation_rate?.trim() === "" ? 0 : Number(cells.cancellation_rate);
  if (!Number.isFinite(cancellation) || cancellation < 0 || cancellation > 1) {
    throw new Error(`line ${line}: cancellation_rate must be 0–1, got "${cells.cancellation_rate}"`);
  }
  const approvedRaw = (cells.is_approved ?? "false").trim().toLowerCase();
  if (approvedRaw !== "true" && approvedRaw !== "false") {
    throw new Error(`line ${line}: is_approved must be true or false, got "${cells.is_approved}"`);
  }
  return {
    line,
    productSlug: cells.product_slug.trim(),
    supplierName: cells.supplier_name.trim(),
    supplierSku: cells.supplier_sku.trim(),
    costCents: parseNonNegativeInt(cells.cost_cents, "cost_cents", line),
    shippingCents: parseNonNegativeInt(cells.shipping_cents, "shipping_cents", line),
    deliveryDaysMin: deliveryMin,
    deliveryDaysMax: deliveryMax,
    stockQuantity: parseNonNegativeInt(cells.stock_quantity, "stock_quantity", line),
    reliabilityScore: reliability,
    cancellationRate: cancellation,
    isApproved: approvedRaw === "true",
    supplierProductId: (cells.supplier_product_id ?? "").trim(),
    warehouse: (cells.warehouse ?? "").trim(),
    retailPriceCents: parseOptionalInt(cells.retail_price_cents ?? "", "retail_price_cents", line),
  };
}

export interface CatalogEntry {
  slug: string;
  name: string;
}

/**
 * Map a validated feed row onto a catalog product. Returns null with a
 * reason when the row cannot be mapped — the caller rejects it and
 * never invents a product from it.
 */
export function mapRowToProduct(
  row: FeedRow,
  catalog: CatalogEntry[],
  existingKeys: Set<string>,
): { mapped: MappedRow } | { rejected: string } {
  const product = catalog.find((p) => p.slug === row.productSlug);
  if (!product) {
    return { rejected: `line ${row.line}: unknown product_slug "${row.productSlug}" — no NED SPEND product matches, row skipped` };
  }
  const key = `${row.productSlug}|${row.supplierName}|${row.supplierSku}`;
  return {
    mapped: {
      ...row,
      action: existingKeys.has(key) ? "update" : "insert",
      productName: product.name,
    },
  };
}

/**
 * Parse + validate + map a whole feed. Pure: no I/O, no DB. The caller
 * supplies the catalog (seed products, or live products) and the set of
 * existing supplier_products keys ("slug|supplier|sku") for the
 * insert/update classification.
 */
export function importFeed(
  text: string,
  catalog: CatalogEntry[],
  existingKeys: Set<string> = new Set(),
): ImportReport {
  const rows = parseCsv(text);
  if (rows.length < 2) {
    throw new Error("Feed has no data rows (header + at least one row required).");
  }
  const header = rows[0].map((h) => h.trim());
  const valid: MappedRow[] = [];
  const rejected: RejectedRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const line = i + 1;
    const cells: Record<string, string> = {};
    header.forEach((h, idx) => {
      cells[h] = rows[i][idx] ?? "";
    });
    try {
      const row = validateFeedRow(cells, line);
      const result = mapRowToProduct(row, catalog, existingKeys);
      if ("rejected" in result) rejected.push({ line, reason: result.rejected });
      else valid.push(result.mapped);
    } catch (err) {
      rejected.push({ line, reason: err instanceof Error ? err.message : String(err) });
    }
  }
  return {
    totalRows: rows.length - 1,
    valid,
    rejected,
    inserted: valid.filter((r) => r.action === "insert").length,
    updated: valid.filter((r) => r.action === "update").length,
  };
}
