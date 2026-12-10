import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

// Kostur stranice — konačni tekst dostavlja vlasnik.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Kolacici" });
  return { title: t("naslovPrivatnost") };
}

export default async function PrivatnostPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("Kolacici");
  const tBack = await getTranslations("Common");

  return (
    <main
      className="min-h-screen bg-[#f4efe6] px-6 py-10"
      style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}
    >
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="font-bold text-[#9b6b12]">
          {tBack("back")}
        </Link>

        <h1 className="mt-8 text-4xl font-bold text-[#2e2923]">
          {t("naslovPrivatnost")}
        </h1>

        <p className="mt-6 text-lg leading-relaxed text-[#6f665a]">
          {t("uPripremi")}
        </p>
      </div>
    </main>
  );
}
