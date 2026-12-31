import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CartPage from "@/components/cart/CartPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Cart");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  await params;
  return <CartPage />;
}
