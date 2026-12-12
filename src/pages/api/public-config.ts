import type { APIRoute } from "astro";
import { serverEnv, json, supabaseConfigured } from "@/lib/server/api";
export const prerender = false;
export const GET: APIRoute = ({ locals }) => {
  const env = serverEnv(locals);
  if (!supabaseConfigured(env)) return json({ error: "Customer sign-in is not configured yet." }, 503);
  return json({ supabaseUrl: env.SUPABASE_URL, supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY });
};
