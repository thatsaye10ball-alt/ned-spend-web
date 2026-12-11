// NED SPEND — Supabase browser client for auth (client components).
//
// Uses @supabase/ssr's createBrowserClient so the session lives in
// cookies — the same cookies middleware.ts refreshes and
// lib/supabase-server.ts reads. That is what makes Google login (and
// email/password sign-in) visible to server pages like /account/orders
// and /admin/*. The plain client in lib/supabase.ts keeps its session
// in localStorage, which the server can never see; it stays for the
// anonymous catalog fetch only.
//
// Nothing here needs a secret key — the publishable key is safe in
// the browser. When Supabase is not configured, `supabaseBrowser` is
// null and callers show the honest "not connected yet" state.

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabasePublicConfigFromEnv } from "./supabase-config";

const publicConfig = supabasePublicConfigFromEnv(process.env);

export const isSupabaseConfigured = publicConfig !== null;

export const supabaseBrowser: SupabaseClient | null = publicConfig
  ? createBrowserClient(publicConfig.url, publicConfig.publishableKey)
  : null;
