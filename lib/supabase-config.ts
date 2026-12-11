// NED SPEND — Supabase public config validation (pure, client-safe).
// Only the project URL + publishable/anon key may ship to the browser.
// A secret/service-role key in NEXT_PUBLIC_* would bypass RLS for every
// visitor, so it is rejected here and the client stays unconfigured.

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

function jwtRole(key: string): string | null {
  const parts = key.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const json = typeof atob === "function"
      ? atob(padded)
      : Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(json) as { role?: unknown };
    return typeof parsed.role === "string" ? parsed.role : null;
  } catch {
    return null;
  }
}

export function validateSupabasePublicConfig(
  url: string | undefined,
  publishableKey: string | undefined,
): { config: SupabasePublicConfig | null; reasons: string[] } {
  const reasons: string[] = [];
  const cleanUrl = url?.trim() ?? "";
  const cleanKey = publishableKey?.trim() ?? "";
  if (!cleanUrl) reasons.push("NEXT_PUBLIC_SUPABASE_URL missing");
  else {
    try {
      const parsed = new URL(cleanUrl);
      const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      if (parsed.protocol !== "https:" && !local) reasons.push("Supabase URL must use https");
      if (parsed.username || parsed.password) reasons.push("Supabase URL must not contain credentials");
    } catch {
      reasons.push("NEXT_PUBLIC_SUPABASE_URL is not a valid URL");
    }
  }
  if (!cleanKey) reasons.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY missing");
  else if (cleanKey.startsWith("sb_secret_") || cleanKey.includes("service_role")) {
    reasons.push("secret/service-role key refused in public Supabase config");
  } else {
    const role = jwtRole(cleanKey);
    if (role && role !== "anon") reasons.push(`Supabase public key role must be anon, got ${role}`);
    if (!cleanKey.startsWith("sb_publishable_") && role !== "anon") {
      reasons.push("Supabase public key is not a publishable/anon key");
    }
  }
  return reasons.length
    ? { config: null, reasons }
    : { config: { url: cleanUrl, publishableKey: cleanKey }, reasons };
}

export function supabasePublicConfigFromEnv(env: Record<string, string | undefined>): SupabasePublicConfig | null {
  return validateSupabasePublicConfig(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ).config;
}
