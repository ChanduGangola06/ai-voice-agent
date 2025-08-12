import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Enable React 19 features
  experimental: {
    reactCompiler: true,
    // Turbopack for faster builds
    turbo: {
      resolveAlias: {
        canvas: "./empty-module.js",
      },
    },
  },
  // Enable static optimization
  reactStrictMode: true,
  // Optimize for production
  swcMinify: true,
};

export default nextConfig;
