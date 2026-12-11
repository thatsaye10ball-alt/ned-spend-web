// Next.js config. optimizePackageImports keeps First Load JS down;
// security headers are baseline hardening (no CSP yet — add one only
// after testing against Supabase/Stripe origins at payment launch).
const nextConfig = {
  experimental: { optimizePackageImports: ["lucide-react"] },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ]}];
  },
};
export default nextConfig;
