import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  cacheComponents: false,

  // Renamed storefront URLs. These run before the proxy, so old links and
  // search results move permanently (308) with their query string intact.
  async redirects() {
    return [
      { from: "explor", to: "explore" },
      { from: "newArrivals", to: "new-arrivals" },
    ].flatMap(({ from, to }) => [
      { source: `/:locale(ar|en)/${from}`, destination: `/:locale/${to}`, permanent: true },
      { source: `/${from}`, destination: `/${to}`, permanent: true },
    ]);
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
