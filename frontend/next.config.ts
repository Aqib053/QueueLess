import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

loadEnvConfig(process.cwd());

/** Where Next forwards `/api/*` in dev (FastAPI on this machine). Override if the API is elsewhere. */
const queuelessApiRewrite =
  process.env.QUEUELESS_API_REWRITE?.trim() || "http://127.0.0.1:8000";

/** Hostnames allowed to load Next dev assets (HMR) from another origin — e.g. your LAN IP. Comma-separated. */
const allowedDevOrigins =
  process.env.QUEUELESS_ALLOWED_DEV_ORIGINS?.split(",")
    .map((h) => h.trim())
    .filter(Boolean) ?? [];

const nextConfig: NextConfig = {
  ...(allowedDevOrigins.length > 0 ? { allowedDevOrigins } : {}),
  turbopack: {
    root: process.cwd(),
  },
  async redirects() {
    return [{ source: "/website", destination: "/", permanent: true }];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${queuelessApiRewrite.replace(/\/$/, "")}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
