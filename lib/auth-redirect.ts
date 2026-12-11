// NED SPEND — safe post-login redirect paths.
//
// After sign-in (email/password or Google) the shopper is sent back to
// the page they came from (?next=). Only internal paths are allowed:
// anything that could leave the site (absolute URLs, protocol-relative
// //evil.example, backslash tricks) falls back to the homepage, so a
// crafted sign-in link can never bounce a signed-in user off-site.

export function safeNextPath(next: string | null | undefined): string {
  if (!next) return "/";
  const value = next.trim();
  if (!value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (value.includes("\\")) return "/";
  return value;
}

/** Absolute OAuth callback URL for the current origin. */
export function authCallbackUrl(origin: string, next?: string | null): string {
  const url = new URL("/auth/callback", origin);
  const safe = safeNextPath(next);
  if (safe !== "/") url.searchParams.set("next", safe);
  return url.toString();
}
