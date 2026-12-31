import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { siteOrigin } from "./site-origin";

/** Each page of a listing gets its own title and points to itself as canonical. */
export async function listingMetadata({
  locale,
  path,
  title,
  page,
}: {
  locale: string;
  path: string;
  title: string;
  page: number;
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "CategoryProducts" });
  const origin = siteOrigin();
  return {
    title: page > 1 ? t("pageTitle", { title, page }) : title,
    alternates: origin
      ? { canonical: `${origin}/${locale}${path}${page > 1 ? `?page=${page}` : ""}` }
      : undefined,
  };
}
