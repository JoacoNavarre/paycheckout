import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Partial Prerendering: static shell first, dynamic parts stream in via <Suspense>.
  cacheComponents: true,
  partialPrefetching: true,
  // The contracts package ships TypeScript source.
  transpilePackages: ["@paycheckout/contracts"],
};

export default nextConfig;
