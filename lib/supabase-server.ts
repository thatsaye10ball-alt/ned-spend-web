// NED SPEND — Supabase server client (for server components / pages).
//
// Uses @supabase/ssr so the session cookie is read on the server. This
// is what lets /admin/* and /seller/* check the signed-in user and their
// role BEFORE rendering protected content — a client-side check alone
// would still ship the protected HTML to the browser.
//
// IMPORTANT — what this does and does not do:
//   * It enforces the UI gate: not signed in -> sign-in prompt, wrong
//     role -> not-authorized page, and the protected content is never
//     rendered in those cases.
//   * It does NOT replace RLS. The database policies in migrations
//     0001–0004 are the real enforcement for data access; this gate only
//     controls what the pages show. RLS still has to be tested with
//     separate customer / seller / admin accounts before any live
//     transaction (see migration 0004 header).
//   * Session refresh is handled by middleware.ts, which refreshes the
//     session cookie on every request (added 2026-12-07).

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublicConfigFromEnv } from "./supabase-config";

export function createSupabaseServerClient() {
  const config = supabasePublicConfigFromEnv(process.env);
  if (!config) return null;
  const cookieStore = cookies();
  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a server component: setting cookies is not
          // allowed there, so the session refresh is skipped in that
          // path. middleware.ts refreshes the session on every request.
        }
      },
    },
  });
}

export type ProfileRole = "customer" | "seller" | "admin";

/** The signed-in user and their profile role, or null when not signed in. */
export async function getSessionUser(): Promise<{
  id: string;
  email: string | undefined;
  role: ProfileRole;
} | null> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  // profiles.role is set by the auth trigger (migration 0002) and can
  // only be changed by an admin (prevent_role_escalation trigger).
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  const role = (profile?.role as ProfileRole | undefined) ?? "customer";
  return { id: user.id, email: user.email, role };
}
