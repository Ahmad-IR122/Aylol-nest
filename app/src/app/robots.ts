import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteOrigin } from "@/lib/seo/site-origin";

export default async function robots(): Promise<MetadataRoute.Robots> {
  // The public origin is only known at request time on Vercel.
  await connection();
  const origin = siteOrigin();
  return {
    rules: {
      userAgent: "*",
      // The FAQ page loads its delivery fees from /api/shipping. Pages marked
      // noindex (cart, checkout, sign-in) stay crawlable so the tag can be read.
      allow: ["/", "/api/shipping"],
      disallow: ["/api/", "/ar/admin", "/en/admin"],
    },
    sitemap: origin ? `${origin}/sitemap.xml` : undefined,
  };
}
