// Generate docs/SCALING_RANK_500.md from lib/draft-500.ts ranking.
// Admin/internal: contains supplier names, costs and margins.
import { writeFileSync } from "fs";
import { DRAFT_500, PILOT_100, draft500Summary } from "../lib/draft-500";

const money = (c: number | null) => (c == null ? "locked" : `$${(c / 100).toFixed(2)}`);
const s = draft500Summary();
const lines: string[] = [
  "# NED SPEND — 500 High-Scaling Ranking + Pilot 100 (DRAFT only)",
  "",
  "Prepared 2026-12-11. All 500 draft products ranked by scaling score",
  "from evidence on file only. Nothing published/live/spent; publish-ready",
  "stays 0 — photo/resale permission, fresh stock and admin + owner",
  "approval still block every row.",
  "",
  "## Scoring /100 (honest limits)",
  "",
  "- Demand /25: CJ Lists count where the audit recorded it (only",
  "  Pet Carrier Backpack, 4,489 Lists); Printful bestseller note = 15;",
  "  unknown demand = 5. No demand figure is invented.",
  "- Margin /25: verified margin scores full (35% → 10, +0.5 per point);",
  "  locked shipping gets partial headroom credit only, never a guess.",
  "- US shipping /20: CJ US warehouse + $0 verified = 20; Printful US",
  "  fulfillment paid/slower = 14; US ships-from with locked shipping = 7.",
  "- Stock /15: known audit depth; unknown = 3 (fresh sync required);",
  "  Printful print-on-demand = 8.",
  "- Small/light /15: name heuristic only (no verified weights on file),",
  "  + Home/Pet/Car priority, + single-unit. Bulky names penalised.",
  "- Penalties: 2-pack −6, 3-pack −10 (bundle unconfirmed), audit red",
  "  flag (trademark/brand/mismatch) −5, photo permission pending −2.",
  "",
  "## Summary",
  "",
  `- Total ranked: ${s.total} · cost verified ${s.costVerified} · margin ≥35% verified ${s.marginVerified35} · publish-ready 0`,
  `- Top score: ${s.topScore} · pilot cutoff score: ${s.pilotCutoffScore}`,
  `- Pilot 100 by supplier: ${Object.entries(s.pilotBySupplier).map(([k, v]) => `${k} ${v}`).join(" · ")}`,
  `- Pilot 100 by category: ${Object.entries(s.pilotByCategory).map(([k, v]) => `${k} ${v}`).join(" · ")}`,
  `- Pilot margin ≥35% verified: ${s.pilotMarginVerified35}/100 · pilot stock known: ${s.pilotStockKnown}/100`,
  "- Pilot = greedy top-ranked unique base products (no bundle duplicates).",
  "",
  "## Pilot 100 (launch order)",
  "",
  "| Pilot # | Rank | Product | Supplier | Category | Score | Wholesale | Shipping | Retail | Margin | Stock | Lists |",
  "|---:|---:|---|---|---|---:|---:|---:|---:|---|---:|---:|",
  ...PILOT_100.map((p, i) =>
    `| ${i + 1} | ${p.scalingRank} | ${p.name} | ${p.supplier} | ${p.category} | ${p.scalingScore} | ${money(p.wholesaleCents)} | ${money(p.shippingCents)} | ${money(p.retailCents)} | ${p.marginPercent == null ? "unverified" : `${p.marginPercent}%`} | ${p.stockQuantity ?? "unknown"} | ${p.demandLists ?? "unknown"} |`),
  "",
  "## Full ranking 1–500",
  "",
  "| Rank | Product | Supplier | Category | Qty | Score | Margin | Stock | Pilot |",
  "|---:|---|---|---|---:|---:|---|---:|---|",
  ...DRAFT_500.map((p) =>
    `| ${p.scalingRank} | ${p.name} | ${p.supplier} | ${p.category} | ${p.quantity} | ${p.scalingScore} | ${p.marginPercent == null ? "unverified" : `${p.marginPercent}%`} | ${p.stockQuantity ?? "unknown"} | ${p.pilot100 ? "yes" : ""} |`),
  "",
  "## Next verification (in pilot order)",
  "",
  "1. CJ written photo/resale permission (ticket T202612120129242671) —",
  "   unlocks the CJ pilot rows' photos; re-check Lists/stock via API.",
  "2. Confirm locked shipping (TopDawg/Wholesale2B/Doba pilot rows) and",
  "   fresh stock for every pilot row before any publish decision.",
  "3. Confirm 2/3-pack bundle availability only after single-unit pilot",
  "   rows prove demand; bundles rank below singles by design.",
  "",
];
writeFileSync(process.argv[2] ?? "docs/SCALING_RANK_500.md", lines.join("\n"));
console.log(JSON.stringify(s, null, 1));
console.log("top10:", DRAFT_500.slice(0, 10).map((p) => `#${p.scalingRank} ${p.name} (${p.supplier}, ${p.scalingScore})`).join(" | "));
