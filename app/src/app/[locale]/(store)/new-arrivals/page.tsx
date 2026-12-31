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
  return pageMetadata("newArrivals", {
    locale,
    path: collections.newArrivals.path,
    page: categoryPageNumber(page),
  });
}

export default async function NewArrivalsPage({ params, searchParams }: Props) {
  const [{ locale }, { page }] = await Promise.all([params, searchParams]);
  return (
    <CategoryProductPage collection="newArrivals" locale={locale} page={categoryPageNumber(page)} />
  );
}
