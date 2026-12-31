import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { customDomainOrigin, LEGACY_HOST } from "./src/lib/seo/site-origin.ts";

const nextConfig: NextConfig = {
  cacheComponents: false,

  // Renamed storefront URLs. These run before the proxy, so old links and
  // search results move permanently (308) with their query string intact.
  async redirects() {
    const renamed = [
      { from: "explor", to: "explore" },
      { from: "newArrivals", to: "new-arrivals" },
    ].flatMap(({ from, to }) => [
      { source: `/:locale(ar|en)/${from}`, destination: `/:locale/${to}`, permanent: true },
      { source: `/${from}`, destination: `/${to}`, permanent: true },
    ]);

    // Starts once NEXT_PUBLIC_APP_URL names the shop's own domain, so search
    // engines move everything they know about the old address to the new one.
    const origin = customDomainOrigin();
    if (!origin) return renamed;
    return [
      {
        source: "/:path*",
        has: [{ type: "host" as const, value: LEGACY_HOST.replaceAll(".", "\\.") }],
        destination: `${origin}/:path*`,
        permanent: true,
      },
      ...renamed,
    ];
  },

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", port: "", pathname: "/**" },
    ],
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
