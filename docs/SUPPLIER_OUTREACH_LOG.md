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

## Batch 2 — professional follow-ups (logo signature + account IDs)

Sending when logged; confirmations pending report, so sent dates stay
blank until the send report lands — never guessed.

| # | Supplier | Channel | Account ID |
|---|----------|---------|------------|
| 6 | CJdropshipping | Help Center chat / support | CJ6163960 |
| 7 | Printful | Contact form | Nedspend689@gmail.com |
| 8 | Wholesale2B | Ticket follow-up | Member 571220 · Ticket #625369 |
| 9 | TopDawg | Support chat | Retailer ID 87089 |
| 10 | Doba | Email reply to Ellen | Retailer ID 10886691 |

Each message includes everything the supplier needs: NED SPEND,
Jamir Mitchell, ned-spend-web.vercel.app, Nedspend689@gmail.com,
account/retailer/member/ticket IDs, free-account status, categories
(Home/Pet/Car priority, nine departments), wholesale $10–$35 /
retail $30–$100 targets, US shipping preference, supplier-direct
fulfillment ("we never see or touch a package"), catalog, photo +
commercial permission, prices/variations, API/CSV/XML, shipping,
tracking, returns, resale permission, logo signature. Never sent:
home address, phone, passwords, tax IDs, payment info.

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
