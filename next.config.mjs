// Next.js config.
//
// optimizePackageImports: lucide-react ships one icon per module, but
// without this Next bundles the whole icon set into the shared chunk.
// Scoping the import to the icons actually used keeps First Load JS
// down (measured on the 2026-12-07 optimization pass).

const nextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
