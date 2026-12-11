# NED SPEND — RLS account test plan

Status: **not run live**. Needs Supabase access + separate test accounts.
Do not use real customer/seller data. Migrations 0008 and 0009 were
applied and verified 2026-12-11; this account matrix is still to run.

## Accounts
Create in Supabase Auth (test emails only): `customer-a`, `customer-b`,
`seller-a` (pending store), `seller-b` (approved store), `admin`.
Set only `admin` profile role to `admin` server-side/SQL editor.
Seed one order + item + shipment + return for customer-a, one product
per seller, one supplier_products row with a cost.

## Matrix — every row must pass
| Actor | Check | Expected |
|---|---|---|
| anon | select active products/product_images/categories | allowed |
| anon | select supplier_products, orders, profiles, stripe_webhook_events | denied/empty |
| customer-a | select own orders/items/shipments/returns/events | allowed |
| customer-a | select customer-b order/return | empty |
| customer-a | insert order/order_item/shipment/payment_event | denied |
| customer-a | insert return pending_review, own order+item | allowed |
| customer-a | insert return with customer-b item or refund_cents set | denied (0008) |
| customer-a | review product never delivered to them | denied (0008) |
| customer-a | update own profile role to admin | denied by trigger |
| seller-a pending | insert product active or draft | denied until store approved (0008) |
| seller-b approved | insert own product draft/pending_review | allowed |
| seller-b | insert own product active / update status to active | denied |
| seller-b | read/edit seller-a product, supplier_products costs | empty/denied |
| seller-b | read order items/shipments for own products only | scoped |
| admin | manage products/sellers/orders/returns, read audit/price history | allowed |
| service role | webhook claim insert duplicate event id | unique violation = duplicate |

## Record
Date, project ref, migration versions applied, tester, pass/fail per row,
and any policy changed. A single fail blocks live payments/seller data.
