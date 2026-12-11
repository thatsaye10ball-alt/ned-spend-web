// NED SPEND — OAuth callback (Google login lands here).
//
// Supabase redirects the browser back to /auth/callback?code=... after
// Google sign-in. This route exchanges the code for a session (stored
// in cookies via lib/supabase-server.ts, refreshed by middleware.ts)
// and sends the shopper to the page they came from (?next=, internal
// paths only). On any failure it returns to the sign-in page with a
// plain error instead of a blank screen.
//
// NOTE: this code alone does not turn Google login on. The Google
// provider must be enabled in the Supabase dashboard first — exact
// steps in docs/GOOGLE_LOGIN.md.

import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase-server";
import { safeNextPath } from "../../../lib/auth-redirect";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${next}`);
      }
    }
  }

  const signIn = new URL("/auth/sign-in", origin);
  signIn.searchParams.set(
    "error",
    "Google sign-in did not finish. Please try again, or sign in with email and password.",
  );
  if (next !== "/") signIn.searchParams.set("next", next);
  return NextResponse.redirect(signIn);
}
