import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CategoryProductPage, categoryPageNumber } from "@/components/products/CategoryProductPage";
import { collections } from "@/lib/products/collections";
import { listingMetadata } from "@/lib/seo/listing-metadata";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ locale }, { page }] = await Promise.all([params, searchParams]);
  const t = await getTranslations({ locale, namespace: "CategoryProducts" });
  return listingMetadata({
    locale,
    path: collections.newArrivals.path,
    title: t("newArrivals"),
    page: categoryPageNumber(page),
  });
}

export default async function NewArrivalsPage({ params, searchParams }: Props) {
  const [{ locale }, { page }] = await Promise.all([params, searchParams]);
  return (
    <CategoryProductPage collection="newArrivals" locale={locale} page={categoryPageNumber(page)} />
  );
}
