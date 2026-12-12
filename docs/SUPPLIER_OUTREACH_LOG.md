# NED SPEND — Supplier Outreach Log + Learning System

Owner rules (2026-12-11):

1. **Never the same supplier twice in one batch.** Every batch is a
   numbered, ordered list; each supplier appears at most once per
   batch. A follow-up is a **new batch**, never a repeat send.
2. **Log every send in order** — seq, batch, supplier, channel,
   account ID, sent date, logo signature, confirmation/ticket, reply
   status, permission/photo/feed answers, next follow-up, outcome.
3. **Always learning, always optimizing to the best decision.** Every
   reply, quote, feed test, sample, or order updates the scorecard;
   the recommendation re-ranks with reasons. The system **never
   auto-sends and never auto-buys** — it recommends, the owner decides.

Code: `lib/supplier-outreach-log.ts` (admin-only). Admin view:
`/admin/inventory` → Supplier outreach log + learning scorecard.
Duplicate-send guard: `validateOutreachLog` + `canSendToSupplier`,
covered by tests in `scripts/run-tests.ts`.

## Message standard (template: `lib/outreach.ts`)

Every outreach message uses `buildOutreachMessage` — personalized per
supplier, business details only, no personal information:

- **Subject:** `NED SPEND partnership inquiry — dropship catalog,
  photo permission & API/CSV (<supplier>)`
- **Ask, confirmed in writing:** direct-to-customer fulfillment for a
  custom website, full catalog access, wholesale pricing / MOQ / fees,
  photo + resale permission, US shipping rates and estimates,
  per-order tracking, returns/refund terms, and inventory API or
  CSV/XML feed.
- **Pilot terms stated up front:** wholesale $10–$35, retail
  $30–$100, ~40 pilot products, 35% margin floor, supplier-direct
  shipping (NED SPEND never touches a package).
- **Signature:** Founder, NED SPEND — Shop More. Spend Less. +
  website + business email. Where the channel supports HTML, the
  NED SPEND logo is embedded in the signature
  (`buildOutreachHtmlSignature`); the message text never announces an
  attachment.
- Sending stays one by one with the owner's go-ahead — never bulk,
  never the same supplier twice in a batch.

## Batch 1 — initial outreach (2026-12-11)

| # | Supplier | Channel | Account ID | Confirmation | Reply | Permission / Photo / Feed |
|---|----------|---------|------------|--------------|-------|---------------------------|
| 1 | CJdropshipping | Help Center chat | CJ6163960 | Chat "Connecting…", no reply seen | sent, no reply | pending / pending / pending |
| 2 | Printful | Contact form | free acct Nedspend689@gmail.com | Confirmation received | sent, no reply | pending / pending / confirmed (REST API) |
| 3 | Wholesale2B | Support ticket | Member 571220 | Ticket #625369 | reply received, needs answer | pending / pending / pending (paid data plan) |
| 4 | TopDawg | Support chat | Retailer ID 87089 | AI reply confirmed dropshipping + API/CSV | reply received | confirmed / confirmed (terms) / pending (paid tiers) |
| 5 | Doba | Contact form | Retailer ID 10886691 | "Submitted Successfully"; Ellen replied asking Retailer ID | reply received, needs answer | confirmed / confirmed (terms) / pending (paid tiers) |

Alibaba: not sent yet (sign-in/support pending). Spocket: skipped
(no free tier / no custom-store API).

## Batch 2 — professional follow-ups (sent 2026-12-11)

All five confirmed sent, in this order. Business details only;
next follow-up 2026-12-18 if no reply.

| # | Supplier | Channel | Account ID | Confirmation |
|---|----------|---------|------------|--------------|
| 6 | Doba | Contact form | Retailer ID 10886691 | 11:18 AM PST — Submitted Successfully; text logo signature; no ticket number |
| 7 | Printful | Contact form | Nedspend689@gmail.com | 12:31 PM PST — message received; text logo signature; no ticket number |
| 8 | Wholesale2B | Ticket reply | Member 571220 · Ticket #625369 | 12:39 PM PST — reply posted in ticket thread; text logo signature |
| 9 | CJdropshipping | Email to support@cjdropshipping.com | CJ6163960 | 12:47 PM PST — Message sent; logo attached; no ticket number yet |
| 10 | TopDawg | Email reply to support@topdawg.com | Retailer ID 87089 | 12:47 PM PST — Message sent in existing thread; logo attached |

Each message included everything the supplier needs: NED SPEND,
ned-spend-web.vercel.app, Nedspend689@gmail.com,
account/retailer/member/ticket IDs, free-account status, categories
(Home/Pet/Car priority, nine departments), wholesale $10–$35 /
retail $30–$100 targets, US shipping preference, supplier-direct
fulfillment ("we never see or touch a package"), catalog, photo +
commercial permission, prices/variations, API/CSV/XML, shipping,
tracking, returns, resale permission, logo signature. Never sent:
personal phone/address, passwords, tax IDs, payment info.

## 120 ready batch (sent 2026-12-11)

31 sent, 12 skipped with logged reasons, 77 still queued
(73 confirm-contact-first + 4 eligibility-check). Full numbered
list with per-target status: `docs/OUTREACH_120.md`; machine-readable
status in `lib/outreach-120.ts`, shown in the admin outreach section.

## Learning scorecard

Signals 0–5 (null = unmeasured, excluded; score renormalizes and
confidence shows % of weight measured): reply speed 15, permission
clarity 20, feed/API access 20, shipping 15, margin 20, returns 10.
Update a signal only from a real reply, quote, feed test, sample, or
order. A supplier with permission or photo not confirmed is blocked
from publishing no matter how high the score.

Seeded 2026-12-11 from audits + batch 1 replies (see
`SUPPLIER_SIGNALS` evidence strings). The admin page shows the ranked
table, best-potential supplier, fastest publishable path, blockers,
and the current recommended decision with reasons.

## How to log the next send

1. New batch number (`nextBatchNumber`), one entry per supplier.
2. Check `canSendToSupplier(log, supplier, batch)` before sending.
3. Record confirmation/ticket and reply status when known; update
   answers + signals from the actual reply.
4. Re-read the recommendation; owner approves the next move.
