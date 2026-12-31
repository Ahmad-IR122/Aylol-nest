"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

type Props = {
  onLanguageChange?: () => void;
};

export function LanguageSwitcher({ onLanguageChange }: Props) {
  const locale = useLocale();
  const pathname = usePathname();
  const otherLocale = locale === "ar" ? "en" : "ar";

  // A real link, so crawlers can discover the other language version.
  return (
    <Button
      variant="ghost"
      size="sm"
      asChild
      className="min-h-11 min-w-11 px-2 font-bold lg:min-h-7 lg:min-w-0 lg:px-2.5"
    >
      <Link
        href={pathname}
        locale={otherLocale}
        hrefLang={otherLocale}
        replace
        onClick={() => onLanguageChange?.()}
        // The accessible name must contain the visible text (WCAG 2.5.3).
        aria-label={locale === "ar" ? "Switch to English" : "عربي – التبديل إلى العربية"}
      >
        {locale === "ar" ? "EN" : "عربي"}
      </Link>
    </Button>
  );
}
