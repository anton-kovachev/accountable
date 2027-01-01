import { join } from "node:path";

import type { NextConfig } from "next";

// The end-to-end tests set these, so that they do not touch a running app.
const apiUrl = process.env.API_URL ?? "http://127.0.0.1:8000";
const distDir = process.env.NEXT_DIST_DIR ?? ".next";

const nextConfig: NextConfig = {
  distDir,
  turbopack: { root: join(__dirname, "..") },
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  // Stops `next dev` from writing into AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
