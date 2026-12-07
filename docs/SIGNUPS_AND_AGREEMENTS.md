# NED SPEND — Sign-ups and agreements checklist

Prepared 2026-12-07. Nothing below has been signed, created, or paid for
yet, except where marked DONE. Each item needs the user's go-ahead, and
several need the user to sign in or approve a payment in their own browser.

## DONE

| Item | Status |
| --- | --- |
| Supabase account + project `ned-spend` | DONE 2026-12-07. Account Nedspend689@gmail.com, project ref qpjgodehkenltnnqepnb, Free/Nano, us-east-1. Migrations 0001–0007 applied live, seed live. |
| Git local backup | DONE 2026-12-07. Local repo, 3 commits, .env.local excluded. No remote yet. |

## SIGN-UPS — website and code

| Service | Why | Cost to start | What it needs from the user |
| --- | --- | --- | --- |
| GitHub repo | Code backup + Vercel deploy source | Free tier | Create a repo (e.g. `ned-spend-web`) under the user's GitHub account, or let Muse create it in the browser while signed in. Then push the local commits. |
| Vercel | Host the website | Free tier for eligible dev use | Sign in (saved Vercel login exists), create a project, connect the GitHub repo, set the two `NEXT_PUBLIC_SUPABASE_*` vars. Secret key never goes in the browser. |
| Domain | `nedspend.com` or similar | Paid — price varies, only when user approves | Pick the exact domain, approve the price, buy it (registrar or Vercel). User said do not buy a domain yet — still on hold until they say go. |

## SIGN-UPS — payments

| Service | Why | Cost to start | What it needs from the user |
| --- | --- | --- | --- |
| Stripe | Customer checkout | Free to create; fees only on transactions, subject to approval | Business details, bank account, identity verification. Stripe decides approval. No test charges until the user approves. |
| Stripe Connect | Seller payouts | Part of Stripe, subject to approval | Seller onboarding details. Payouts only after Stripe approval. |

## SIGN-UPS — later, only when needed

| Service | Why | When |
| --- | --- | --- |
| Meilisearch / Algolia | Advanced product search | When the catalog outgrows client-side search. |
| Inngest / Trigger.dev | Background jobs (stock sync, order routing) | When scheduled sync is needed. |
| Resend | Order emails | Before launch, when order emails are needed. |
| Twilio | Shipping texts | Before launch, when shipping texts are needed. |
| Sentry | Error monitoring | Before launch. |
| PostHog | Analytics | Before launch. |
| Supabase Storage | Product images | When real product photos are uploaded. |

## AGREEMENTS — do not sign without legal review

| Agreement | Why | Status |
| --- | --- | --- |
| Supplier agreement (per supplier) | Wholesale price, shipping, returns, who pays for what, resale authorization | NOT drafted, NOT signed. Needs the supplier's terms + a legal professional before signing. |
| Seller agreement (per seller) | Commission, payouts, returns, listing rules | NOT drafted, NOT signed. Needs a legal professional before signing. |
| Terms of Service / Privacy Policy (customer-facing) | What customers agree to, how data is used | NOT drafted, NOT published. Needs a legal professional before launch. |

Rules that stay in force: no supplier order before payment is verified,
no automatic supplier purchasing until test orders, reconciliation and
refund handling work, no double orders from a repeated webhook, no
selling on stale stock without flagging it, and no expensive system
before it is needed.
