// NED SPEND — session-refresh middleware.
//
// Runs on every request: reads the Supabase session cookie and refreshes
// it when expired, so a signed-in user is not silently dropped mid-visit
// (the gap noted in lib/supabase-server.ts). It does NOT decide who may
// see a page — /admin/* and /seller/* still check the role server-side,
// and RLS in migrations 0001–0007 is the real data enforcement.
// No redirect here: visitors to protected pages get the sign-in prompt
// from the page itself, and public pages stay public.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublicConfigFromEnv } from "./lib/supabase-config";

export async function middleware(request: NextRequest) {
  const config = supabasePublicConfigFromEnv(process.env);
  const response = NextResponse.next({ request });

  // No Supabase configured (local seed-only mode): nothing to refresh.
  if (!config) return response;

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getUser() refreshes the session cookie when it has expired.
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // Skip static assets and images; run on pages and API routes.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
