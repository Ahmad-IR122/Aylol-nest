import { SearchX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function StoreNotFound() {
  const t = await getTranslations("NotFound");
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[#F8F6F1] px-6 py-16 text-center text-[#3B342D] dark:bg-[#171512] dark:text-[#F8F6F1]">
      <SearchX className="mb-6 size-12 text-[#a97872] dark:text-[#d4a39b]" aria-hidden="true" />
      <p className="text-sm text-[#6B5D4F] dark:text-[#C9B8A4]">404</p>
      <h1 className="mt-3 text-3xl font-semibold">{t("title")}</h1>
      <p className="mt-4 max-w-md leading-7 text-[#6B5D4F] dark:text-[#C9B8A4]">
        {t("description")}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center rounded-full bg-[#3B342D] px-6 font-semibold text-white dark:bg-[#E8DED4] dark:text-[#3B342D]"
        >
          {t("backHome")}
        </Link>
        <Link
          href="/new-arrivals"
          className="inline-flex min-h-12 items-center rounded-full border border-[#3B342D] px-6 font-semibold dark:border-[#E8DED4]"
        >
          {t("newArrivals")}
        </Link>
      </div>
    </main>
  );
}
