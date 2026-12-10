import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata, ResolvingMetadata } from "next";
import { K, naslovnaSlika, naslovneSlike } from "@/lib/naslovne-slike";
import Image from "next/image";
import { optimizabilnaSlika } from "@/lib/slike-url";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import SiteHeader from "@/components/SiteHeader";
import HeroSlideshow from "@/components/HeroSlideshow";
import PretragaTermina from "@/components/PretragaTermina";
import OdVinogradaDoMora from "@/components/OdVinogradaDoMora";
import { prisma } from "@/lib/prisma";
import { tekstZa } from "@/config/vino-dozivljaji";

// ISR: kartice objekata čitaju najnižu cijenu iz cjenika.
export const revalidate = 3600;

// og:image iz admina (/admin/naslovne-slike) samo za početnu. Namjerno NE u
// layoutu: tamo bi svaka statična stranica u buildu radila upit u bazu.
// Ostala polja openGrapha/Twittera preuzimaju se iz layouta.
export async function generateMetadata(
  _props: { params: Promise<{ locale: string }> },
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const og = await naslovnaSlika(K.og);
  if (!og) return {};
  const p = await parent;
  return {
    openGraph: { ...(p.openGraph as Metadata["openGraph"]), images: [{ url: og }] },
    twitter: { ...(p.twitter as Metadata["twitter"]), images: [og] },
  };
}

// "od X € / noć" = najniža aktivna cijena noćenja u sezoni 2027.
const SEZONA_CIJENA = 2027;

const fallbackHeroImages = [
  "/images/hero1.webp",
  "/images/hero2.webp",
  "/images/hero3.webp",
  "/images/hero4.webp",
];

const OBJEKTI_KEYS = [
  { key: "houseArt", slug: "house-art", href: "/objekti/house-art", naziv: "House Art" },
  { key: "marty", slug: "marty", href: "/objekti/marty", naziv: "Luxury Apartments Marty" },
  { key: "eva", slug: "eva", href: "/objekti/eva", naziv: "Apartments Eva" },
] as const;

async function najnizeCijene(): Promise<Record<string, number | null>> {
  const cijene = await prisma.cjenik.findMany({
    where: {
      aktivno: true,
      datumOd: {
        gte: new Date(Date.UTC(SEZONA_CIJENA, 0, 1)),
        lt: new Date(Date.UTC(SEZONA_CIJENA + 1, 0, 1)),
      },
      jedinica: { objekt: { naziv: { in: OBJEKTI_KEYS.map((o) => o.naziv) } } },
    },
    select: { cijenaNocenja: true, jedinica: { select: { objekt: { select: { naziv: true } } } } },
  });
  return Object.fromEntries(
    OBJEKTI_KEYS.map((o) => {
      const c = cijene.filter((x) => x.jedinica.objekt.naziv === o.naziv).map((x) => x.cijenaNocenja);
      return [o.key, c.length ? Math.round(Math.min(...c)) : null];
    }),
  );
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  // Naslovne slike iz admina (/admin/naslovne-slike); prazno = zadano.
  const izbor = await naslovneSlike([K.pocetnaHero, ...OBJEKTI_KEYS.map((o) => K.kartica(o.slug))]);
  const heroImages = izbor[K.pocetnaHero].length ? izbor[K.pocetnaHero] : fallbackHeroImages;
  const t = await getTranslations("Home");
  const tFooter = await getTranslations("Footer");
  const cijene = await najnizeCijene();
  const tVino = tekstZa(locale);

  return (
    <main
      className="min-h-screen bg-[#f4efe6]"
      style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}
    >
      <SiteHeader />

      {/* pt prati ukupnu visinu fiksnog headera (mobitel: 104 + ~36 lang + 64 grid = ~204). */}
      <section className="relative min-h-[86vh] overflow-hidden pt-[204px] md:pt-[224px]">
        <HeroSlideshow images={heroImages} />

        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-black/70" />

        <div className="relative z-10 flex min-h-[calc(92vh-174px)] flex-col justify-end gap-8 px-6 pb-12 md:min-h-[72vh] md:px-20 md:pb-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl text-white">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-[#d6b36a] md:mb-4 md:text-sm md:tracking-[0.35em]">
              {t("heroEyebrow")}
            </p>

            <h1 className="text-6xl font-bold leading-none md:text-8xl">
              {t("heroTitle")}
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90 md:mt-6 md:text-xl">
              {t("heroSubtitle")}
            </p>

            <div className="mt-6 grid gap-3 text-sm font-bold text-white/95 md:flex md:flex-wrap md:items-center md:gap-4">
              <a
                href="tel:+38598700415"
                className="border border-white/30 bg-black/25 px-4 py-3 backdrop-blur transition hover:bg-white/15"
              >
                {t("heroPhoneLabel")}
              </a>

              <a
                href="mailto:rezervacije@malinska-stay.hr"
                className="border border-white/30 bg-black/25 px-4 py-3 backdrop-blur transition hover:bg-white/15"
              >
                {t("heroEmail")}
              </a>
            </div>

            <div className="mt-7 grid gap-3 md:mt-8 md:flex md:flex-wrap md:gap-4">
              <a
                href="#objekti"
                className="border border-white/70 bg-white/10 px-7 py-4 text-center font-bold text-white backdrop-blur transition hover:bg-white/20"
              >
                {t("heroCtaObjekti")}
              </a>
            </div>
          </div>

          {/* Pretraga: bijela kartica preko slike; kalendar je link u kartici. */}
          <div className="w-full max-w-[440px] shrink-0">
            <PretragaTermina />
          </div>
        </div>
      </section>

      <section id="objekti" className="mx-auto max-w-7xl scroll-mt-[204px] px-6 py-16 md:scroll-mt-[224px]">
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.28em] text-[#9b7a4c]">
              {t("sectionEyebrow")}
            </p>

            <h2 className="text-4xl font-bold text-[#2e2923]">
              {t("sectionTitle")}
            </h2>

            <p className="mt-5 max-w-3xl text-lg leading-relaxed text-[#6f665a]">
              {t("sectionDescription")}
            </p>
          </div>

          <div className="border border-[#e4d6c0] bg-white p-6 shadow-[0_12px_35px_rgba(0,0,0,0.08)]">
            <div className="text-lg font-bold text-[#2e2923]">
              {t("quickOverviewTitle")}
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#6f665a]">
              <div>✓ {t("quickOverview.houseArt")}</div>
              <div>✓ {t("quickOverview.marty")}</div>
              <div>✓ {t("quickOverview.eva")}</div>
              <div>✓ {t("quickOverview.calendar")}</div>
              <div>
                ✓ {t("phoneLabel")}{" "}
                <a
                  href="tel:+38598700415"
                  className="font-bold text-[#9b6b12] hover:underline"
                >
                  +385 98 700 415
                </a>
              </div>
              <div>
                ✓ {t("emailLabel")}{" "}
                <a
                  href="mailto:rezervacije@malinska-stay.hr"
                  className="font-bold text-[#9b6b12] hover:underline"
                >
                  rezervacije@malinska-stay.hr
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {OBJEKTI_KEYS.map((objekt, index) => (
            <Link
              key={objekt.key}
              href={objekt.href}
              className="group border border-white/80 bg-white p-7 shadow-[0_12px_35px_rgba(0,0,0,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(0,0,0,0.14)]"
              style={{
                animation: "cardUp 700ms ease both",
                animationDelay: `${index * 120}ms`,
              }}
            >
              {izbor[K.kartica(objekt.slug)][0] && (
                <div className="relative -mx-7 -mt-7 mb-6 aspect-[16/10] overflow-hidden">
                  <Image
                    src={izbor[K.kartica(objekt.slug)][0]}
                    alt={t(`objekti.${objekt.key}.naziv`)}
                    fill
                    sizes="(min-width: 1024px) 400px, 100vw"
                    unoptimized={!optimizabilnaSlika(izbor[K.kartica(objekt.slug)][0])}
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
              )}
              <div className="mb-5 text-sm font-bold uppercase tracking-[0.22em] text-[#c79a57]">
                {t("objektNumberPrefix")} 0{index + 1}
              </div>

              <h3 className="text-xl font-bold text-[#2e2923]">
                {t(`objekti.${objekt.key}.naziv`)}
              </h3>

              <div className="mt-3 border-l-4 border-[#c79a57] pl-4 text-sm font-bold text-[#5f5549]">
                {t(`objekti.${objekt.key}.info`)}
              </div>

              <p className="mt-5 min-h-[96px] text-base leading-relaxed text-[#6f665a]">
                {t(`objekti.${objekt.key}.opis`)}
              </p>

              <div className="mt-7 flex items-end justify-between gap-3 border-t border-[#eadcc5] pt-5">
                <span className="font-bold text-[#9b6b12]">{t("openObjekt")}</span>
                {cijene[objekt.key] !== null && (
                  <span className="text-right text-lg font-black text-[#2e2923]">
                    {tVino.odCijena(cijene[objekt.key]!)}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <OdVinogradaDoMora locale={locale} />

      <footer className="border-t border-[#e4d6c0] bg-[#0b252b] px-6 py-10 text-center text-white">
        <div className="text-xl font-bold tracking-[0.18em]">
          {tFooter("brand")}
        </div>

        <div className="mt-3 text-sm uppercase tracking-[0.25em] text-[#d6b36a]">
          {tFooter("tagline")}
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-4 text-sm font-bold">
          <a
            href="tel:+38598700415"
            className="border border-white/20 px-4 py-2 transition hover:bg-white/10"
          >
            +385 98 700 415
          </a>

          <a
            href="mailto:rezervacije@malinska-stay.hr"
            className="border border-white/20 px-4 py-2 transition hover:bg-white/10"
          >
            rezervacije@malinska-stay.hr
          </a>
        </div>
      </footer>

      <style>{`
        @keyframes heroFade {
          0% { opacity: 0; transform: scale(1.04); }
          8% { opacity: 1; }
          30% { opacity: 1; }
          40% { opacity: 0; transform: scale(1.10); }
          100% { opacity: 0; }
        }

        @keyframes cardUp {
          from { opacity: 0; transform: translateY(22px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .posebne-btn {
          background: linear-gradient(270deg, #0b3f4a, #00c8bd, #0b3f4a);
          background-size: 300% 300%;
          animation: posebneGlow 3s ease infinite;
        }

        @keyframes posebneGlow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
    </main>
  );
}
