import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { JsonLd } from "@/components/common/JsonLd";
import HeroSection from "@/components/home/HeroSection";
import StoreBenefits from "@/components/home/StoreBenefits";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import PromoBanner from "@/components/home/PromoBanner";
import NewArrivals from "@/components/home/NewArrivals";
import { getHomeProducts } from "@/lib/products/storefront";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { siteOrigin } from "@/lib/seo/site-origin";
import { storeData } from "@/lib/seo/structured-data";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata("home", { locale, path: "" });
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  const [{ featured, arrivals }, t] = await Promise.all([
    getHomeProducts(),
    getTranslations({ locale, namespace: "Seo" }),
  ]);
  const origin = siteOrigin();
  return (
    <main>
      {origin && (
        <JsonLd data={storeData(origin, locale === "ar" ? "ar" : "en", t("home.description"))} />
      )}
      <HeroSection />
      <StoreBenefits />
      <FeaturedProducts {...featured} />
      <PromoBanner />
      <NewArrivals {...arrivals} />
    </main>
  );
}
