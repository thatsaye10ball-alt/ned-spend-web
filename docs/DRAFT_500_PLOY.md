# NED SPEND — 500-product Ploy draft (2026-12-11)

100 each: CJdropshipping, Printful, Wholesale2B, TopDawg, Doba.
Syncee free plan is browse-only (no API/export confirmed; automation
$39.99/mo, user keeping free), so Doba is the fifth 100 until Sam
provides a feed/export.

Source: 200 audited real candidates (40/supplier, `lib/candidate-data.ts`).
Each supplier's 100 = 40 base + 40 2-pack/variant drafts + 20
3-pack/variant drafts. Bundle/variant costs are arithmetic from audited
unit costs; availability at derived cost must be confirmed with the
supplier. Nothing invented, scraped, published or live.

- Cost verified: 422/500 (Doba free tier hides most wholesale)
- Margin ≥35% verified (cost+shipping known): 138/500; rest conditional
  on hidden shipping — never guessed
- Publish-ready: 0. Blockers per row in `lib/draft-500.ts`: bundle/
  variant confirmation, hidden cost/shipping, photo/resale permission,
  fresh stock, admin + owner approval.
- Ploy export is retail-only (`scripts/export-ploy-draft-500.ts` →
  Ploy `src/lib/catalog/draft-500.ts`): no supplier names/costs/margins,
  photo-pending placeholder, Availability checking, draft tag.
- Ploy catalog browser paginates 24/page (Show more) for performance;
  categories/search/sort/filters cover all 500.

Scaling rank (2026-12-11): all 500 scored/ranked in `lib/draft-500.ts`
(demand Lists where recorded, verified margin, US shipping, stock,
small/light heuristic); Ploy export is in rank order with pilot-100
unique base products tagged "featured". Full table + method:
`docs/SCALING_RANK_500.md` (regenerate: `npx tsx scripts/rank-draft-500.ts docs/SCALING_RANK_500.md`).
