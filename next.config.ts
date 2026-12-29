import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
};

export default nextConfig;
