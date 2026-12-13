# NED SPEND — everything inside Ploy (one website/app)

UI unchanged. APIs are Astro SSR server routes in this Ploy site:
- GET /api/health, /api/public-config, /api/catalog
- POST /api/checkout/session -> Stripe hosted checkout, returns to Ploy /checkout/success|cancel
- POST /api/stripe/webhook -> order creation/reconciliation (test only) +
  automatic gated auto-fulfillment of every paid+reconciled order
- GET /api/orders, /api/orders/[id]; POST /api/returns (customer bearer token, RLS)
- POST /api/admin/suppliers/cj/import (dry-run default), /api/admin/suppliers/cj/sync
- POST /api/admin/suppliers/printful/import (dry-run), /api/admin/suppliers/cj/tracking-sync
- POST /api/admin/orders/tracking, /api/admin/orders/auto-fulfill (admin retry, orderId only)
- POST /api/admin/products/approve (image+fresh US stock+freight+35% gate)
- POST /api/admin/refunds (admin-approved test refund), GET /api/admin/automations

## Ploy env Secrets to paste (names only)
SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY,
STRIPE_TEST_MODE=true, STRIPE_SECRET_KEY (test), STRIPE_WEBHOOK_SECRET,
CJ_API_KEY, PRINTFUL_API_TOKEN
Non-secret config: AUTO_BUY_ENABLED (true/false), CJ_LOGISTIC_NAME,
CJ_FROM_COUNTRY_CODE (default US)

## Stripe webhook (sandbox/test)
URL: https://nedspend689.ploy.build/api/stripe/webhook
Events: checkout.session.completed, checkout.session.async_payment_succeeded,
checkout.session.async_payment_failed, checkout.session.expired,
payment_intent.succeeded, payment_intent.payment_failed, charge.refunded,
refund.created, refund.updated
Copy its signing secret into Ploy env STRIPE_WEBHOOK_SECRET.

## Auto-fulfillment (every paid order, gated)
Flow: Stripe paid+reconciled -> webhook creates/finds the order -> if
AUTO_BUY_ENABLED=true, fulfillPaidOrder runs automatically (duplicate
webhook/order also attempts it if the order is still
awaiting_admin_approval/exception). Admin retry/manual trigger:
POST /api/admin/orders/auto-fulfill with {orderId} only — no per-order
approval/balance/test booleans.

Gates before any supplier call (any failure = exception recorded in
fulfillment_exceptions + fulfillment_status=exception, blockers returned,
nothing guessed):
- AUTO_BUY_ENABLED=true and Stripe test mode (live auto-buy is refused in
  this build: "live auto-buy not enabled in this build")
- payment_status=paid; complete shipping name/address/city/state/postal/country
- every item has an approved supplier_products offer (is_approved=true) from
  CJdropshipping or Printful, synced <=24h ago, stock >= quantity, cost > 0
- CJ: supplier_sku = CJ variant sku, CJ_API_KEY set, CJ_LOGISTIC_NAME set
  (exact logistic name — confirm this), CJ_FROM_COUNTRY_CODE (default US)
- Printful: supplier_sku = numeric sync_variant_id, PRINTFUL_API_TOKEN set

Idempotency / no double order: the order is atomically claimed
awaiting_admin_approval|exception -> approved before any supplier call; a
supplier with an existing sent/confirmed supplier_orders row (with
reference) is skipped on retry; external refs are deterministic
(order_number + "-CJ" / "-PF"). Mixed-supplier carts place one supplier
order per supplier; partial failure -> exception, succeeded suppliers are
never re-placed. Each attempt is a supplier_orders row
(pending -> sent/failed, reference, message, total_cost_cents estimate from
approved offer cost+shipping).

Supplier calls: CJ POST /shopping/order/createOrderV2 (payType=2 balance
payment, shopLogisticsType=2); Printful POST /orders. In this Stripe
test-mode build CJ runs with isSandbox=1 and Printful with confirm=0
(draft) — no real charge and no real fulfillment. Supplier failure does
not fail the webhook (200 + exception recorded; retry via admin endpoint).
On success fulfillment_status=supplier_ordered and the customer sees a
plain "being prepared" event (no supplier name/cost); tracking then syncs
into the customer account.

Prerequisites before this can place real orders later: Ploy Starter sync so
this code is live in Ploy; CJ_LOGISTIC_NAME exact value (confirm this);
variant-level supplier_sku mapping at import (CJ variant sku / Printful
sync_variant_id); funded CJ balance (payType=2) and a Printful payment
method; live Stripe keys + payout bank + live-mode gates as a separate
approved change. Live money is still blocked.

## Still required before real selling
Supabase migration 0011 applied; admin role; CJ pilot import/approve;
Stripe 4242 test order + duplicate webhook + auto-fulfill sandbox/draft
test + return/refund test; live payout bank + support details + live keys
as separate approved change.
