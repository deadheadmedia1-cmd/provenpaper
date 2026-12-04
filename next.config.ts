import type { NextConfig } from "next";

/**
 * Default: server-capable (required for booking, auth, webhooks).
 * DEPLOY_TARGET=standalone → Hostinger/PM2 production image layout.
 * DEPLOY_TARGET=static → marketing-only static export (no DB ops).
 */
const deployTarget = process.env.DEPLOY_TARGET;
const output =
  deployTarget === "standalone"
    ? ("standalone" as const)
    : deployTarget === "static"
      ? ("export" as const)
      : undefined;

const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";

const nextConfig: NextConfig = {
  ...(output ? { output } : {}),
  trailingSlash: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  devIndicators: false,
  experimental: {
    agentUpgrade: "security",
  },
  async headers() {
    if (allowIndexing) return [];
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive, nosnippet",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
