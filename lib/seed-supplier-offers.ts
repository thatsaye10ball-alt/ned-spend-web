// NED SPEND — seed supplier offers. SERVER-ONLY. DO NOT IMPORT FROM
// CLIENT COMPONENTS.
//
// This is a thin wrapper around lib/seed-supplier-offers-data.ts. It
// imports "server-only" first, so any client-component import fails at
// build time instead of silently shipping supplier pricing into the
// browser bundle. Server components import THIS file; Node scripts
// (sync/fulfil workers) import the data file directly.
//
// Supplier costs are AliExpress/Alibaba SINGLE-UNIT prices from the Dec
// 2026 research, BEFORE shipping and duty unless a shipping figure is
// shown on the offer — they are NOT verified live prices and some were
// estimates in the research. Stock, delivery days and reliability figures
// are ILLUSTRATIVE PLACEHOLDERS — the research gave costs, not stock
// levels or delivery times. Treat every one as unconfirmed until a
// supplier feed syncs.

import "server-only";

export * from "./seed-supplier-offers-data";
