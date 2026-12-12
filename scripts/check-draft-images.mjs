#!/usr/bin/env node
// Validates the Ploy draft catalog: >=400 draft products, unique slugs,
// every draft image is a local original placeholder (no scraped/fake
// supplier photos), and placeholder files exist. Draft only — no publish.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(root, "src/lib/catalog/draft-500.ts"), "utf8");
const slugs = [...source.matchAll(/"slug": "([^"]+)"/g)].map((m) => m[1]);
const departments = [...source.matchAll(/"department": "([^"]+)"/g)].map((m) => m[1]);
const errors = [];

if (slugs.length < 400) errors.push(`expected >=400 draft products, got ${slugs.length}`);
if (new Set(slugs).size !== slugs.length) errors.push("duplicate draft slugs");
if (/https?:\/\//.test(source)) errors.push("external image URL in draft catalog (scraping risk)");

for (const dept of new Set(departments)) {
  const file = join(root, "public/placeholders", `${dept}.svg`);
  if (!existsSync(file)) errors.push(`missing placeholder for ${dept}`);
}

const index = readFileSync(join(root, "src/lib/catalog/index.ts"), "utf8");
if (!index.includes("placeholder-permission-pending")) {
  errors.push("imageStatus placeholder-permission-pending not wired in catalog index");
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  `draft catalog OK: ${slugs.length} products, ${new Set(departments).size} department placeholders, 0 external images`,
);
