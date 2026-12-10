import type { Metadata } from "next";
import { K, naslovnaSlika } from "@/lib/naslovne-slike";
import { optimizabilnaSlika } from "@/lib/slike-url";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import SiteHeader from "@/components/SiteHeader";
import { DOZIVLJAJI, KONTAKT, NAJAM_BRODA_URL, PRIKAZI_TODO, PRIKAZI_VINO, VINARIJA_URL, VINO_AKTIVNO, tekstZa } from "@/config/vino-dozivljaji";

// Doživljaji: numerirani blokovi (01 Vino Kostanjevec, …). Sadržaj u
// config/vino-dozivljaji.ts. Statična stranica.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = tekstZa(locale).dozivljaji;
  return {
    title: `${t.naslov} · Malinska Stay`,
    description: t.metaOpis,
    alternates: {
      canonical: locale === routing.defaultLocale ? "/dozivljaji" : `/${locale}/dozivljaji`,
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, l === routing.defaultLocale ? "/dozivljaji" : `/${l}/dozivljaji`]),
      ),
    },
  };
}

export default async function DozivljajiPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const fotoVino = await naslovnaSlika(K.vino);

  const t = tekstZa(locale).dozivljaji;
  const tHome = await getTranslations("Home");

  return (
    <main className="min-h-screen bg-[#f4efe6]" style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}>
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-6 pb-10 pt-[236px] md:pt-[256px]">
        <h1 className="text-5xl font-bold text-[#2e2923] md:text-6xl">{t.naslov}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#6f665a]">
          {t.uvod}
          {PRIKAZI_TODO && <span className="ml-2 bg-red-600 px-1.5 text-xs font-bold text-white">TODO</span>}
        </p>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-6 pb-20">
        {DOZIVLJAJI.filter((d) => d.id !== "vino" || PRIKAZI_VINO).map((d, i) => {
          const b = t.blokovi[d.id];
          const foto = d.id === "vino" && fotoVino ? fotoVino : d.foto;
          const prikaziGumb = d.vinarija && (VINARIJA_URL || PRIKAZI_TODO);
          return (
            <section
              key={d.id}
              id={d.id}
              className="grid scroll-mt-[236px] overflow-hidden border border-[#e4d6c0] bg-white shadow-[0_12px_35px_rgba(0,0,0,0.08)] md:scroll-mt-[256px] md:grid-cols-2"
            >
              <div className={`relative min-h-[260px] md:min-h-[360px] ${i % 2 ? "md:order-2" : ""}`}>
                <Image src={foto} alt={b.naslov} fill sizes="(min-width: 768px) 560px, 100vw" unoptimized={!optimizabilnaSlika(foto)} className="object-cover" />
              </div>
              <div className="flex flex-col justify-center p-8 md:p-12">
                {d.id === "vino" && !VINO_AKTIVNO && (
                  <p className="mb-3 self-start bg-red-600 px-2 py-0.5 text-xs font-bold text-white">VINO_AKTIVNO = false — u produkciji skriveno</p>
                )}
                <div className="text-5xl font-black text-[#c79a57]">{String(i + 1).padStart(2, "0")}</div>
                <h2 className="mt-3 text-3xl font-bold text-[#2e2923]">{b.naslov}</h2>
                <p className="mt-4 text-lg leading-relaxed text-[#6f665a]">
                  {b.tekst}
                  {PRIKAZI_TODO && d.todo && (
                    <span className="ml-2 bg-red-600 px-1.5 text-xs font-bold text-white">TODO tekst</span>
                  )}
                </p>
                {prikaziGumb && (
                  <a
                    href={VINARIJA_URL ?? "#vino"}
                    target={VINARIJA_URL ? "_blank" : undefined}
                    rel={VINARIJA_URL ? "noopener noreferrer" : undefined}
                    className="mt-7 inline-block self-start border border-[#caa870] bg-[#c79a57] px-7 py-4 font-bold text-white transition hover:brightness-95"
                  >
                    {t.gumbVinarija} ↗
                    {!VINARIJA_URL && <span className="ml-2 bg-red-600 px-1.5 text-xs">TODO URL</span>}
                  </a>
                )}
                {d.id === "brod" && (
                  <div className="mt-7">
                    <a
                      href={NAJAM_BRODA_URL ?? KONTAKT.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block border border-[#caa870] bg-[#c79a57] px-7 py-4 font-bold text-white transition hover:brightness-95"
                    >
                      {NAJAM_BRODA_URL ? `${t.gumbBrodUrl} ↗` : `${t.gumbBrod} · WhatsApp`}
                    </a>
                    {!NAJAM_BRODA_URL && (
                      <p className="mt-3 text-sm font-bold text-[#6f665a]">
                        <a href={KONTAKT.telefonHref} className="hover:text-[#9b6b12] hover:underline">
                          {KONTAKT.telefon}
                        </a>
                        <span className="mx-2 text-[#c79a57]">·</span>
                        <a href={`mailto:${KONTAKT.email}`} className="hover:text-[#9b6b12] hover:underline">
                          {KONTAKT.email}
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>
          );
        })}

        <div className="text-center">
          <Link href="/kalendar" className="inline-block bg-[#071e24] px-8 py-4 font-bold text-white transition hover:bg-[#0b3f4a]">
            {tHome("heroCtaCalendar")} →
          </Link>
        </div>
      </div>
    </main>
  );
}
