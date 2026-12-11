// Next.js config. optimizePackageImports keeps First Load JS down;
// Security headers are baseline hardening. CSP is REPORT-ONLY until
// it is verified against Supabase/Stripe/Google origins in a real
// browser; enforcing an untested CSP could break sign-in/checkout.
const nextConfig = {
  experimental: { optimizePackageImports: ["lucide-react"] },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Content-Security-Policy-Report-Only", value: [
        "default-src 'self'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
        "form-action 'self' https://checkout.stripe.com",
        "img-src 'self' data: blob: https:",
        "font-src 'self' data:",
        "style-src 'self' 'unsafe-inline'",
        "script-src 'self' 'unsafe-inline'",
        "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com",
      ].join("; ") },
    ]}];
  },
};
export default nextConfig;
