// NED SPEND — product importer (CLI).
//
// Imports a supplier-authorized product feed (CSV) and maps each row
// onto an existing NED SPEND product by product_slug, upserting the
// supplier mapping into supplier_products under an import_jobs record
// — the same path as the sync worker (scripts/sync-suppliers.ts).
//
// DRY-RUN BY DEFAULT: without --live it validates and maps the feed,
// prints exactly what would be inserted/updated/rejected, and writes
// nothing. Live mode needs --live plus SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY in the environment (or .env.local — never
// commit it, never put the service-role key in a NEXT_PUBLIC_ var).
//
// Safety (user-locked rules): a bad row is rejected and skipped, never
// written; an unknown product_slug is rejected, never invented; a
// supplier that does not exist in the database is skipped, never
// invented. Nothing here places an order or touches a price —
// pricing is the smart-pricing engine's job, with its margin floor.
//
// Usage:
//   npm run import:products -- --file scripts/sample-import-feed.csv
//   npm run import:products -- --file <feed.csv> --live
//   npm run import:products -- --file <feed.csv> --live --supplier "Seed Supplier A"

import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { importFeed } from "../lib/feed-import";
import { SEED_PRODUCTS } from "../lib/seed-products";

function parseArgs(argv: string[]): { file: string; live: boolean; supplierFilter: string | null } {
  let file = "";
  let live = false;
  let supplierFilter: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--file" && argv[i + 1]) file = argv[++i];
    else if (argv[i] === "--live") live = true;
    else if (argv[i] === "--supplier" && argv[i + 1]) supplierFilter = argv[++i];
  }
  if (!file) {
    console.error("Usage: npm run import:products -- --file <feed.csv> [--live] [--supplier \"Name\"]");
    process.exit(1);
  }
  return { file, live, supplierFilter };
}

async function main(): Promise<void> {
  const { file, live, supplierFilter } = parseArgs(process.argv.slice(2));
  const text = readFileSync(file, "utf-8");

  // Seed catalog is the mapping reference until live products are
  // confirmed in the database; the live path below re-checks each
  // slug against the database before writing.
  const catalog = SEED_PRODUCTS.map((p) => ({ slug: p.slug, name: p.name }));
  const report = importFeed(text, catalog);

  console.log(`Feed: ${file}`);
  console.log(
    `Rows: ${report.totalRows} total — ${report.inserted} would insert, ${report.updated} would update, ${report.rejected.length} rejected.`,
  );
  for (const r of report.rejected) console.log(`  REJECTED — ${r.reason}`);
  for (const r of report.valid) {
    console.log(
      `  ${r.action === "insert" ? "INSERT" : "UPDATE"} ${r.productName} (${r.productSlug}) / ${r.supplierName} / ${r.supplierSku}: cost $${(r.costCents / 100).toFixed(2)}, shipping $${(r.shippingCents / 100).toFixed(2)}, stock ${r.stockQuantity}, delivery ${r.deliveryDaysMin ?? "?"}–${r.deliveryDaysMax ?? "?"} days, approved=${r.isApproved}`,
    );
  }

  if (!live) {
    console.log("Dry run (default) — nothing was written to the database. Add --live to import.");
    process.exit(report.valid.length === 0 ? 1 : 0);
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error("Live mode needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.");
    process.exit(1);
  }
  const supabase: SupabaseClient = createClient(supabaseUrl, serviceKey);

  const rows = supplierFilter
    ? report.valid.filter((r) => r.supplierName === supplierFilter)
    : report.valid;
  if (rows.length === 0) {
    console.log("No valid rows to import after filtering.");
    process.exit(0);
  }

  let imported = 0;
  let failed = report.rejected.length;
  const bySupplier = new Map<string, typeof rows>();
  for (const r of rows) {
    const list = bySupplier.get(r.supplierName) ?? [];
    list.push(r);
    bySupplier.set(r.supplierName, list);
  }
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
        console.error(`  Product not found in database, skipping line ${row.line}: ${row.productSlug}`);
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
      event_type: "product_import",
      details: { source: file, imported: jobImported, failed: jobFailed },
    });
    console.log(`  ${supplierName}: ${jobImported} imported, ${jobFailed} failed.`);
  }

  console.log(`Done: ${imported} imported, ${failed} failed/rejected.`);
  process.exit(failed > 0 && imported === 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Import failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
