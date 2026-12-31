import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { collections } from "@/lib/products/collections";
import { getSitemapProducts } from "@/lib/products/storefront";
import { siteOrigin } from "@/lib/seo/site-origin";

const pages = [
  "",
  "/explore",
  ...Object.values(collections).map(({ path }) => path),
  "/contact",
  "/faq",
  "/exchange-policy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // A database failure is thrown on purpose: search engines retry an error, but
  // would treat a sitemap without products as the full list.
  const products = await getSitemapProducts();
  const origin = siteOrigin();
  if (!origin) return [];

  const entries: { path: string; lastModified?: Date }[] = [
    ...pages.map((path) => ({ path })),
    ...products.map(({ slug, updatedAt }) => ({
      path: `/products/${slug}`,
      lastModified: updatedAt,
    })),
  ];
  return entries.flatMap(({ path, lastModified }) => {
    const languages = Object.fromEntries(
      routing.locales.map((locale) => [locale, `${origin}/${locale}${path}`]),
    );
    return routing.locales.map((locale) => ({
      url: languages[locale],
      lastModified,
      alternates: { languages },
    }));
  });
}
