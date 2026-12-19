import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@santa/core"],
  reactStrictMode: true,
};

export default nextConfig;
