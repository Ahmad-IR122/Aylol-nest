import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { siteOrigin } from "./site-origin";

export type SeoPage =
  | "home"
  | "explore"
  | "boys"
  | "girls"
  | "babies"
  | "newArrivals"
  | "contact"
  | "faq"
  | "exchangePolicy";

type Content = {
  locale: string;
  path: string;
  title: string;
  description: string;
  image?: { url: string; alt: string };
};

/** Canonical, language links and share tags that every public page needs. */
export async function buildMetadata(content: Content): Promise<Metadata> {
  const { locale, path, title, description, image } = content;
  const t = await getTranslations({ locale, namespace: "Seo" });
  const origin = siteOrigin();
  const canonical = origin && `${origin}/${locale}${path}`;
  const images = image
    ? [image]
    : origin
      ? [
          {
            url: `${origin}/images/share.jpg`,
            width: 1200,
            height: 630,
            alt: t("shareImageAlt"),
          },
        ]
      : [];
  return {
    title,
    description,
    alternates: canonical
      ? {
          canonical,
          languages: Object.fromEntries(
            routing.locales.map((language) => [language, `${origin}/${language}${path}`]),
          ),
        }
      : undefined,
    openGraph: {
      title,
      description,
      type: "website",
      siteName: locale === "ar" ? "أيلول نيست" : "Aylol Nest",
      locale: locale === "ar" ? "ar_PS" : "en_US",
      url: canonical,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** Metadata for a fixed page, or for one page of a product listing. */
export async function pageMetadata(
  name: SeoPage,
  { locale, path, page = 1 }: { locale: string; path: string; page?: number },
): Promise<Metadata> {
  const [t, listing] = await Promise.all([
    getTranslations({ locale, namespace: "Seo" }),
    getTranslations({ locale, namespace: "CategoryProducts" }),
  ]);
  const title = t(`${name}.title`);
  return buildMetadata({
    locale,
    path: page > 1 ? `${path}?page=${page}` : path,
    title: page > 1 ? listing("pageTitle", { title, page }) : title,
    description: t(`${name}.description`),
  });
}
