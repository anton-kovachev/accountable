import { join } from "node:path";

import type { NextConfig } from "next";

// The end-to-end tests set these, so that they do not touch a running app.
const apiUrl = process.env.API_URL ?? "http://127.0.0.1:8000";
const distDir = process.env.NEXT_DIST_DIR ?? ".next";
// The proxy sends the backend its own host name, so it has to check the caller's itself.
// Next.js drops the port and anchors the pattern, which is why the group is needed.
const localHost = "(?:localhost|127\\.0\\.0\\.1)";

const nextConfig: NextConfig = {
  distDir,
  turbopack: { root: join(__dirname, "..") },
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  // Stops `next dev` from writing into AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        has: [{ type: "host", value: localHost }],
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
