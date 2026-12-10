import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { provjeriPotpisOdjave } from "@/lib/odjava-zahvala";
import { potvrdiOdjavuZahvale } from "./actions";

// Odjava od mailova/SMS-a zahvale (link iz maila zahvale: ?g=gostId&s=potpis).
// Otvaranje linka NE odjavljuje (skeneri linkova u mailu) — tek klik na gumb.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function OdjavaPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ g?: string; s?: string; gotovo?: string; greska?: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const { g = "", s = "", gotovo, greska } = await searchParams;
  const t = await getTranslations("Odjava");
  const tBack = await getTranslations("Common");

  const valjan = !gotovo && !greska && provjeriPotpisOdjave(g, s);

  let sadrzaj: React.ReactNode;
  if (gotovo) {
    sadrzaj = <p className="mt-6">{t("gotovo")}</p>;
  } else if (!valjan) {
    sadrzaj = <p className="mt-6">{t("nevaljanLink")}</p>;
  } else {
    sadrzaj = (
      <form action={potvrdiOdjavuZahvale} className="mt-6">
        <input type="hidden" name="g" value={g} />
        <input type="hidden" name="s" value={s} />
        <input type="hidden" name="locale" value={locale} />
        <p>{t("uvod")}</p>
        <button
          type="submit"
          className="mt-6 cursor-pointer bg-[#2e2923] px-6 py-3 font-bold text-white transition hover:bg-[#4a4137]"
        >
          {t("gumb")}
        </button>
      </form>
    );
  }

  return (
    <main
      className="min-h-screen bg-[#f4efe6] px-6 py-10"
      style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}
    >
      <div className="mx-auto max-w-2xl text-lg leading-relaxed text-[#4f473d]">
        <Link href="/" className="font-bold text-[#9b6b12]">
          {tBack("back")}
        </Link>
        <h1 className="mt-8 text-3xl font-bold text-[#2e2923]">{t("naslov")}</h1>
        {sadrzaj}
      </div>
    </main>
  );
}
