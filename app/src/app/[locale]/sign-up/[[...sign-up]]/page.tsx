import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";

type Props = {
  params: Promise<{ locale: string }>;
};

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SignUpPage({ params }: Props) {
  const { locale } = await params;

  return (
    <main
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="flex min-h-[75vh] items-center justify-center px-4 py-12"
    >
      <SignUp
        routing="hash"
        signInUrl={`/${locale}/sign-in`}
        forceRedirectUrl={`/${locale}/auth/redirect`}
      />
    </main>
  );
}
