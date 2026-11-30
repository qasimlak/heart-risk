import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@heart-risk/model-schema", "@heart-risk/risk-engine"],
};

export default nextConfig;
