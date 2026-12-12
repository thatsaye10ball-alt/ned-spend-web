# NED SPEND — everything inside Ploy (one website/app)

UI unchanged. APIs are Astro SSR server routes in this Ploy site:
- GET /api/health, /api/public-config, /api/catalog
- POST /api/checkout/session -> Stripe hosted checkout, returns to Ploy /checkout/success|cancel
- POST /api/stripe/webhook -> order creation/reconciliation (test only)
- GET /api/orders, /api/orders/[id]; POST /api/returns (customer bearer token, RLS)
- POST /api/admin/suppliers/cj/import (dry-run default), /api/admin/suppliers/cj/sync
- POST /api/admin/products/approve (image+fresh US stock+freight+35% gate)
- POST /api/admin/refunds (admin-approved test refund), GET /api/admin/automations

## Ploy env Secrets to paste (names only)
SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY,
STRIPE_TEST_MODE=true, STRIPE_SECRET_KEY (test), STRIPE_WEBHOOK_SECRET, CJ_API_KEY

## Stripe webhook (sandbox/test)
URL: https://nedspend689.ploy.build/api/stripe/webhook
Events: checkout.session.completed, checkout.session.async_payment_succeeded,
checkout.session.async_payment_failed, checkout.session.expired,
payment_intent.succeeded, payment_intent.payment_failed, charge.refunded,
refund.created, refund.updated
Copy its signing secret into Ploy env STRIPE_WEBHOOK_SECRET.

## Still required before real selling
Supabase migration 0011 applied; admin role; CJ pilot import/approve;
Stripe 4242 test order + duplicate webhook + return/refund test;
live payout bank + support details + live keys as separate approved change.
Auto-buy OFF until test order + reconciliation + refunds + owner enable.
