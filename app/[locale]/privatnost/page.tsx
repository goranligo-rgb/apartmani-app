import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import PravniTekst from "@/components/PravniTekst";
import { procitajPravniTekst } from "@/lib/pravni-tekstovi";

// Tekst: pravila/pravila-privatnosti-i-kolacici-XX.md (prvi dio).
// Statično + ISR 1 dan (OIB-ovi iz baze se osvježe najkasnije za 24 h).
export const revalidate = 86400;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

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

  const tBack = await getTranslations("Common");
  const markdown = await procitajPravniTekst(locale, "privatnost");

  return (
    <main
      className="min-h-screen bg-[#f4efe6] px-6 py-10"
      style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}
    >
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="font-bold text-[#9b6b12]">
          {tBack("back")}
        </Link>

        <PravniTekst markdown={markdown} />
      </div>
    </main>
  );
}
