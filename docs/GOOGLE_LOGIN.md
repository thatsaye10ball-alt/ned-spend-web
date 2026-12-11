# NED SPEND — turn on Google login (one-time setup)

The code is done: the sign-in page has a **Continue with Google**
button, and `/auth/callback` finishes the sign-in and sends the
shopper back to the page they came from. Email + password sign-in
keeps working either way.

**Google login will not work live until the steps below are done.**
Until then, tapping the button shows a plain "not switched on yet"
message — nothing is faked. This setup needs the Supabase project
owner (Nedspend689@gmail.com) and about 10 minutes. No money, no new
paid service.

## Step 1 — Create Google OAuth credentials

1. Go to <https://console.cloud.google.com/> signed in with the
   Google account that should own NED SPEND login.
2. Create a project (or pick one), name it e.g. `NED SPEND`.
3. **APIs & Services → OAuth consent screen**: choose **External**,
   app name `NED SPEND`, your support email, save. (While the app is
   in "Testing", only Google accounts you add as test users can sign
   in — publish it when ready for real customers.)
4. **APIs & Services → Credentials → Create credentials → OAuth
   client ID**: application type **Web application**, name
   `NED SPEND web`.
5. Under **Authorized redirect URIs**, add exactly (Supabase shows
   this same URL on its Google provider page — copy it from there to
   be safe):

   ```
   https://qpjgodehkenltnnqepnb.supabase.co/auth/v1/callback
   ```

6. Create, then copy the **Client ID** and **Client secret**. Do not
   paste the secret into chat, code, or GitHub — it goes only into
   Supabase in Step 2.

## Step 2 — Enable Google in Supabase

1. Go to <https://supabase.com/dashboard>, sign in as
   Nedspend689@gmail.com, open the **ned-spend** project.
2. **Authentication → Providers → Google**: turn it **on**, paste the
   Client ID and Client secret from Step 1, save.

## Step 3 — Allow the site's callback URLs in Supabase

1. Still in Supabase: **Authentication → URL Configuration**.
2. **Site URL**: `https://ned-spend-web.vercel.app`
3. **Redirect URLs** — add both:

   ```
   https://ned-spend-web.vercel.app/auth/callback
   http://localhost:3000/auth/callback
   ```

   (Add a custom domain's `/auth/callback` the same way if NED SPEND
   gets one later.)

## Step 4 — Test it

1. Open <https://ned-spend-web.vercel.app/auth/sign-in>.
2. Tap **Continue with Google**, pick your Google account.
3. You should land back on NED SPEND signed in (the sign-in page
   shows "Signed in as …", and Account → Orders recognises you).

If it bounces back with an error, check in order: provider switched
on in Step 2, redirect URI in Google matches Supabase's callback
exactly (Step 1.5), and the site callback is allow-listed (Step 3).
