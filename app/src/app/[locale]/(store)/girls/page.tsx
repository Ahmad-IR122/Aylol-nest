import type { Metadata } from "next";
import { CategoryProductPage, categoryPageNumber } from "@/components/products/CategoryProductPage";
import { collections } from "@/lib/products/collections";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ locale }, { page }] = await Promise.all([params, searchParams]);
  return pageMetadata("girls", {
    locale,
    path: collections.girls.path,
    page: categoryPageNumber(page),
  });
}

export default async function GirlsPage({ params, searchParams }: Props) {
  const [{ locale }, { page }] = await Promise.all([params, searchParams]);
  return <CategoryProductPage collection="girls" locale={locale} page={categoryPageNumber(page)} />;
}
