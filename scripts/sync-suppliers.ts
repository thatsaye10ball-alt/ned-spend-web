// NED SPEND — supplier feed sync worker (skeleton, no live supplier calls).
//
// What it does:
//   Reads a supplier CSV feed, validates every row, and upserts the rows
//   into supplier_products (via the service-role client) under an
//   import_jobs record, so the selection engine in migration 0002 can
//   score the fresh stock/costs. It never calls a supplier API and never
//   places an order — it only syncs the catalog data a feed file gives it.
//
// Usage:
//   npm run sync:suppliers -- --file scripts/sample-supplier-feed.csv --dry-run
//   npm run sync:suppliers -- --file <path-to-feed.csv>
//   npm run sync:suppliers -- --file <path-to-feed.csv> --supplier "Seed Supplier A"
//
// Expected CSV columns (header row required):
//   product_slug, supplier_name, supplier_sku, cost_cents, shipping_cents,
//   delivery_days_min, delivery_days_max, stock_quantity
// Optional columns (defaults shown):
//   reliability_score (50), cancellation_rate (0), is_approved (false),
//   supplier_product_id (empty)
// A row with is_approved=false is still synced, but the selection engine
// will not pick it until an admin approves the mapping.
//
// Credentials:
//   Live mode needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the
//   environment (or a .env.local file — never commit it, never put the
//   service-role key in a NEXT_PUBLIC_ variable). --dry-run needs no
//   credentials and writes nothing. Without credentials and without
//   --dry-run the script refuses to run.
//
// Validation: a row is rejected (counted, reported, and skipped) when a
// required field is missing, a number is not a non-negative integer,
// delivery_days_max < delivery_days_min, reliability is outside 0–100,
// cancellation_rate is outside 0–1, or is_approved is not true/false.
// The product slug must already exist in products and the supplier name
// must already exist in suppliers — the worker never invents a product
// or a supplier from a feed row.

import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type FeedRow = {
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
};

type RejectedRow = { line: number; reason: string };

function parseArgs(argv: string[]): { file: string; dryRun: boolean; supplierFilter: string | null } {
  let file = "";
  let dryRun = false;
  let supplierFilter: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--file" && argv[i + 1]) file = argv[++i];
    else if (argv[i] === "--dry-run") dryRun = true;
    else if (argv[i] === "--supplier" && argv[i + 1]) supplierFilter = argv[++i];
  }
  if (!file) {
    console.error("Usage: npm run sync:suppliers -- --file <feed.csv> [--dry-run] [--supplier \"Name\"]");
    process.exit(1);
  }
  return { file, dryRun, supplierFilter };
}

// Minimal CSV parser: handles quoted fields and commas inside quotes.
// Feed files are supplier-generated, so keep this strict — a malformed
// line is rejected, not guessed at.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

function parseNonNegativeInt(value: string, field: string, line: number): number {
  if (!/^\d+$/.test(value.trim())) throw new Error(`line ${line}: ${field} must be a non-negative integer, got "${value}"`);
  return Number.parseInt(value.trim(), 10);
}

function parseOptionalInt(value: string, field: string, line: number): number | null {
  if (value.trim() === "") return null;
  return parseNonNegativeInt(value, field, line);
}

function validateRow(cells: Record<string, string>, line: number): FeedRow {
  const required = ["product_slug", "supplier_name", "supplier_sku", "cost_cents", "shipping_cents", "delivery_days_min", "delivery_days_max", "stock_quantity"];
  for (const key of required) {
    if ((cells[key] ?? "").trim() === "") throw new Error(`line ${line}: missing required field ${key}`);
  }
  const deliveryMin = parseOptionalInt(cells.delivery_days_min, "delivery_days_min", line);
  const deliveryMax = parseOptionalInt(cells.delivery_days_max, "delivery_days_max", line);
  if (deliveryMin !== null && deliveryMax !== null && deliveryMax < deliveryMin) {
    throw new Error(`line ${line}: delivery_days_max (${deliveryMax}) < delivery_days_min (${deliveryMin})`);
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
  };
}

async function main(): Promise<void> {
  const { file, dryRun, supplierFilter } = parseArgs(process.argv.slice(2));
  const text = readFileSync(file, "utf-8");
  const rows = parseCsv(text);
  if (rows.length < 2) {
    console.error(`No data rows in ${file} (header + at least one row required).`);
    process.exit(1);
  }
  const header = rows[0].map((h) => h.trim());
  const valid: FeedRow[] = [];
  const rejected: RejectedRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const line = i + 1;
    const cells: Record<string, string> = {};
    header.forEach((h, idx) => { cells[h] = rows[i][idx] ?? ""; });
    if (supplierFilter && cells.supplier_name?.trim() !== supplierFilter) continue;
    try {
      valid.push(validateRow(cells, line));
    } catch (err) {
      rejected.push({ line, reason: err instanceof Error ? err.message : String(err) });
    }
  }

  console.log(`Feed: ${file}`);
  console.log(`Rows: ${valid.length} valid, ${rejected.length} rejected, ${rows.length - 1} total.`);
  for (const r of rejected) console.log(`  REJECTED — ${r.reason}`);

  if (dryRun) {
    console.log("Dry run — nothing was written to the database.");
    for (const r of valid) {
      console.log(`  WOULD SYNC ${r.productSlug} / ${r.supplierName} / ${r.supplierSku}: cost $${(r.costCents / 100).toFixed(2)}, shipping $${(r.shippingCents / 100).toFixed(2)}, stock ${r.stockQuantity}, delivery ${r.deliveryDaysMin ?? "?"}–${r.deliveryDaysMax ?? "?"} days, approved=${r.isApproved}`);
    }
    process.exit(rejected.length > 0 && valid.length === 0 ? 1 : 0);
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error("Live mode needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.");
    console.error("Run with --dry-run to validate the feed without credentials, or set both vars first.");
    process.exit(1);
  }
  const supabase: SupabaseClient = createClient(supabaseUrl, serviceKey);

  // Group by supplier so each supplier gets its own import_jobs row.
  const bySupplier = new Map<string, FeedRow[]>();
  for (const r of valid) {
    const list = bySupplier.get(r.supplierName) ?? [];
    list.push(r);
    bySupplier.set(r.supplierName, list);
  }

  let imported = 0;
  let failed = rejected.length;
  for (const [supplierName, supplierRows] of bySupplier) {
    const { data: supplier, error: supplierError } = await supabase
      .from("suppliers")
      .select("id")
      .eq("name", supplierName)
      .maybeSingle();
    if (supplierError || !supplier) {
      console.error(`  Supplier not found, skipping ${supplierRows.length} row(s): ${supplierName}`);
      failed += supplierRows.length;
      continue;
    }
    const { data: job, error: jobError } = await supabase
      .from("import_jobs")
      .insert({ supplier_id: supplier.id, status: "running", source_name: file, total_rows: supplierRows.length })
      .select("id")
      .single();
    if (jobError || !job) {
      console.error(`  Could not create import job for ${supplierName}: ${jobError?.message ?? "unknown error"}`);
      failed += supplierRows.length;
      continue;
    }
    let jobImported = 0;
    let jobFailed = 0;
    for (const row of supplierRows) {
      const { data: product, error: productError } = await supabase
        .from("products")
        .select("id")
        .eq("slug", row.productSlug)
        .maybeSingle();
      if (productError || !product) {
        console.error(`  Product not found, skipping line ${row.line}: ${row.productSlug}`);
        jobFailed++;
        continue;
      }
      const payload = {
        product_id: product.id,
        supplier_id: supplier.id,
        supplier_product_id: row.supplierProductId || null,
        supplier_sku: row.supplierSku,
        cost_cents: row.costCents,
        shipping_cents: row.shippingCents,
        delivery_days_min: row.deliveryDaysMin,
        delivery_days_max: row.deliveryDaysMax,
        stock_quantity: row.stockQuantity,
        reliability_score: row.reliabilityScore,
        cancellation_rate: row.cancellationRate,
        is_approved: row.isApproved,
        last_synced_at: new Date().toISOString(),
        sync_status: "ok",
      };
      const { data: existing } = await supabase
        .from("supplier_products")
        .select("id")
        .eq("product_id", product.id)
        .eq("supplier_id", supplier.id)
        .eq("supplier_sku", row.supplierSku)
        .maybeSingle();
      const { error } = existing
        ? await supabase.from("supplier_products").update(payload).eq("id", existing.id)
        : await supabase.from("supplier_products").insert(payload);
      if (error) {
        console.error(`  Upsert failed, line ${row.line} (${row.productSlug}): ${error.message}`);
        jobFailed++;
      } else {
        jobImported++;
      }
    }
    imported += jobImported;
    failed += jobFailed;
    await supabase.from("import_jobs").update({
      status: jobFailed > 0 ? "needs_review" : "completed",
      imported_rows: jobImported,
      rejected_rows: jobFailed,
      completed_at: new Date().toISOString(),
      error_summary: jobFailed > 0 ? `${jobFailed} row(s) failed — see log above` : null,
    }).eq("id", job.id);
    await supabase.from("supplier_events").insert({
      supplier_id: supplier.id,
      event_type: "feed_sync",
      details: { source: file, imported: jobImported, failed: jobFailed },
    });
    console.log(`  ${supplierName}: ${jobImported} imported, ${jobFailed} failed.`);
  }

  console.log(`Done: ${imported} imported, ${failed} failed/rejected.`);
  process.exit(failed > 0 && imported === 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Sync failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
