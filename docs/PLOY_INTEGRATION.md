# Ploy.ai integration plan — NED SPEND (2026-12-11)

Owner verdict: Ploy made the design "perfect". Ploy is the **design
source**, not the store. The store engine stays this Next.js app on
Vercel + Supabase + Stripe. Nothing publishes from Ploy, no domain
connects to Ploy, and no secret ever goes into Ploy.

## What exists
- Upload ZIP: `NED-SPEND-Ploy-design.zip` (index.html, styles.css,
  teddy logo + favicon, README brief) — uploaded by owner in Ploy
  under "Upload a design".
- Ploy project lives in the owner's Ploy account. Sign-in for setup
  help: Google, Nedspend689@gmail.com (owner completes the secure
  card; free tier only, no payment, no publish, no domain).

## How the design gets into the real store
1. In Ploy, finish/approve the homepage design. Export whatever Ploy
   offers (HTML/CSS zip or GitHub export if available on free tier).
2. Diff the export against `app/HomeClient.tsx` + components. Port
   layout/tokens into Next.js components by hand — never drop Ploy's
   static HTML over the app (it has no cart, catalog, auth, checkout).
3. Keep honesty rules: labelled illustrations until authorized
   supplier photos exist, "Availability checking", genuine discounts
   only, no fake ratings/scarcity/countdowns, Stripe test wording.
4. Verify on the Vercel preview branch first (phone + desktop),
   owner eyeballs, then owner says live before any main push.

## API / integrations — what connects where
- **Stripe**: keys live only in Vercel env (server) + Stripe
  dashboard. Ploy never gets Stripe keys, webhook secrets, or a
  checkout. If Ploy offers a payments integration, decline it.
- **Supabase**: publishable key is public-safe in Vercel env;
  service-role key is server-only in Vercel. Ploy gets neither.
  Catalog data reaches the design only through this app's queries.
- **GitHub/Vercel**: Ploy GitHub export (if free) goes to a throwaway
  review branch, never straight to `main`, never auto-deploy.
- **Supplier feeds**: Kole/Printful/etc. connect to this app's
  importer (`lib/feed-import.ts`), not to Ploy.

## Blockers / owner actions
- [ ] Owner completes Ploy Google sign-in card (Nedspend689).
- [ ] Owner confirms Ploy project name/URL after sign-in.
- [ ] Export design from Ploy (or screenshots if export is paid —
      do not pay without owner approval).
- [ ] Decide: port Ploy look into preview branch for eyeball.
