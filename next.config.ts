import type { NextConfig } from "next";
import pkg from "./package.json" with { type: "json" };

const nextConfig: NextConfig = {
  /* Deployed-build marker (rail footer) — inlined from package.json so the
   * version shown in the portal is always the version being served. */
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
  },
  /* Cache Components disabled: the portal is an authenticated, data-driven
   * internal tool rendered per-request (params/searchParams + per-user API
   * data). Classic SSR semantics keep every route simple and predictable. */
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /* Baseline hardening for every response. CSP is deliberately limited to
   * frame-ancestors (Next.js inline hydration payloads would require nonce
   * plumbing to go stricter — revisit with a nonce strategy, never ship
   * 'unsafe-*' placeholders that pretend to be protection). */
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
};

export default nextConfig;
