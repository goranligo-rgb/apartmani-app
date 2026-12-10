import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import RezervacijaHero from "@/components/RezervacijaHero";
import PretragaTermina from "@/components/PretragaTermina";
import SlikeJedinice from "@/components/SlikeJedinice";
import { BLIZINA_PLAZE, formatEur, mnozina, pretragaTekst, type PretragaTekst } from "@/config/pretraga-tekst";
import {
  MAX_NOCI,
  brojNoci,
  isoDan,
  jeObjektSlug,
  najbliziTermini,
  parsirajDatum,
  pretrazi,
  type SlobodnaJedinica,
} from "@/lib/pretraga";

// Rezultati ovise o trenutnoj zauzetosti — nikad iz cachea.
export const dynamic = "force-dynamic";

type SP = { od?: string; do?: string; odrasli?: string; djeca?: string; objekt?: string };

const OBJEKT_KLJUC = { eva: "eva", marty: "marty", "house-art": "houseArt" } as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: pretragaTekst(locale).metaNaslov, robots: { index: false, follow: true } };
}

function cijeliBroj(v: string | undefined, min: number, max: number, zadano: number) {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : zadano;
}

function danasZagreb(): Date {
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zagreb" }).format(new Date());
  return parsirajDatum(iso)!;
}

function nazivJedinice(j: SlobodnaJedinica, t: PretragaTekst) {
  if (j.objektSlug === "house-art") return t.cijelaKuca;
  return `${t.apartman} ${j.naziv.replace(/^(Marty|Eva)\s+/i, "")}`;
}

function sadrzaj(j: SlobodnaJedinica, t: PretragaTekst) {
  const ima = (...nazivi: string[]) => nazivi.some((n) => j.oprema.includes(n));
  const plaza = BLIZINA_PLAZE[j.objektSlug];
  return [
    plaza ? { ikona: "plaza", tekst: t.sadrzaj.plaza(plaza) } : null,
    ima("Pogled na more") ? { ikona: "more", tekst: t.sadrzaj.more } : null,
    ima("WiFi") ? { ikona: "wifi", tekst: t.sadrzaj.wifi } : null,
    ima("Parking u sklopu objekta", "Privatni parking", "Garaža") ? { ikona: "parking", tekst: t.sadrzaj.parking } : null,
    ima("Terasa", "Balkon") ? { ikona: "terasa", tekst: t.sadrzaj.terasa } : null,
    ima("Bazen", "Zajednički bazen") || j.sharedPool ? { ikona: "bazen", tekst: t.sadrzaj.bazen } : null,
    ima("Klima uređaj") ? { ikona: "klima", tekst: t.sadrzaj.klima } : null,
  ].filter((x): x is { ikona: string; tekst: string } => x !== null);
}

const IKONE: Record<string, React.ReactNode> = {
  plaza: <path d="M3 20h18M5 16c2-1.5 4-1.5 6 0s4 1.5 6 0M12 4v8m0-8c-3 0-5 2-6 4h12c-1-2-3-4-6-4z" />,
  more: <path d="M2 15c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.3 5-1M2 19c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.3 5-1M17 9a3 3 0 1 0-6 0" />,
  wifi: <path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01" />,
  parking: <path d="M5 3h14v18H5zM9 17V7h4a3 3 0 0 1 0 6H9" />,
  terasa: <path d="M3 21V11l9-7 9 7v10M3 15h18M8 21v-6m8 6v-6" />,
  bazen: <path d="M2 18c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.3 5-1M8 15V5a2 2 0 0 1 4 0M16 15V5a2 2 0 0 0-4 0M8 9h8" />,
  klima: <path d="M12 2v20M4.9 6.5l14.2 11M4.9 17.5l14.2-11M9 3.5 12 6l3-2.5M9 20.5 12 18l3 2.5" />,
};

function Ikona({ ime }: { ime: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {IKONE[ime]}
    </svg>
  );
}

function formatDatum(locale: string, iso: string) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T12:00:00Z`),
  );
}

export default async function PretragaPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SP>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const sp = await searchParams;
  const t = pretragaTekst(locale);
  const tObjekti = await getTranslations("Home.objekti");

  const od = parsirajDatum(sp.od);
  const doD = parsirajDatum(sp.do);
  const odrasli = cijeliBroj(sp.odrasli, 1, 12, 2);
  const djeca = cijeliBroj(sp.djeca, 0, 6, 0);
  const osoba = odrasli + djeca;
  const objekt = jeObjektSlug(sp.objekt) ? sp.objekt : undefined;

  let greska: string | null = null;
  if (!od || !doD || doD <= od) greska = t.neispravanUpit;
  else if (od < danasZagreb()) greska = t.prosliDatum;
  else if (brojNoci(od, doD) > MAX_NOCI) greska = t.predugo(MAX_NOCI);

  const upit = !greska && od && doD ? { od, do: doD, osoba, objekt } : null;
  const rezultati = upit ? await pretrazi(upit) : [];
  const alternative = upit && rezultati.length === 0 ? await najbliziTermini(upit) : [];
  const noci = od && doD ? brojNoci(od, doD) : 0;

  const pocetno = {
    od: od ? isoDan(od) : undefined,
    do: doD ? isoDan(doD) : undefined,
    odrasli,
    djeca,
    objekt,
  };

  return (
    <main className="min-h-screen bg-[#f4efe6] text-[#2e2923]" style={{ fontFamily: "Calibri, Arial, sans-serif" }}>
      <RezervacijaHero />

      <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 md:px-6 md:pt-14">
        <h1 className="text-4xl font-bold md:text-5xl">{t.naslov}</h1>
        {upit && (
          <p className="mt-3 text-lg text-[#6f665a]">
            {formatDatum(locale, isoDan(upit.od))} – {formatDatum(locale, isoDan(upit.do))} ·{" "}
            {mnozina(locale, noci, t.noci)} · {mnozina(locale, osoba, t.osoba)}
          </p>
        )}

        <div className="mt-6">
          <PretragaTermina key={JSON.stringify(pocetno)} pocetno={pocetno} izgled="traka" />
        </div>

        {greska && <p className="mt-8 border-l-4 border-[#c79a57] bg-white p-5 font-bold">{greska}</p>}

        {upit && rezultati.length > 0 && (
          <>
            <p className="mt-10 text-sm font-bold uppercase tracking-[0.2em] text-[#9b6b12]">
              {mnozina(locale, rezultati.length, t.slobodnih)}
            </p>
            <ul className="mt-4 grid gap-6">
              {rezultati.map((j) => {
                const naziv = nazivJedinice(j, t);
                const q = new URLSearchParams({
                  jedinicaId: j.jedinicaId,
                  datumOd: isoDan(upit.od),
                  datumDo: isoDan(upit.do),
                  iznosUkupno: String(j.ukupno),
                  brojOsoba: String(osoba),
                });
                if (djeca > 0) q.set("napomena", t.napomenaOsobe(odrasli, djeca));
                const kap = j.osnovniKapacitet + j.dodatniKapacitet;
                return (
                  <li key={j.jedinicaId} className="grid overflow-hidden border border-[#e5d8c4] bg-white shadow-sm md:grid-cols-[380px_1fr]">
                    <SlikeJedinice
                      slike={j.slike}
                      alt={`${j.objektNaziv} — ${naziv}`}
                      oznakaSve={t.sveFotografije(j.slike.length)}
                      oznakaZatvori={t.zatvori}
                    />
                    <div className="flex flex-col gap-4 p-5 md:flex-row md:p-7">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#9b6b12]">{j.objektNaziv}</p>
                        <h2 className="mt-1 text-2xl font-bold md:text-3xl">{naziv}</h2>
                        <p className="mt-3 leading-relaxed text-[#6f665a]">{tObjekti(`${OBJEKT_KLJUC[j.objektSlug]}.opis`)}</p>
                        <p className="mt-3 text-sm font-bold text-[#2e2923]">
                          {t.doOsoba(kap)}
                          {j.dodatniKapacitet > 0 && ` (${j.osnovniKapacitet}+${j.dodatniKapacitet})`}
                          {j.brojSpavacihSoba ? ` · ${mnozina(locale, j.brojSpavacihSoba, t.spavaceSobe)}` : ""}
                          {` · ${mnozina(locale, j.brojKupaona, t.kupaone)}`}
                        </p>
                        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#4f473d]">
                          {sadrzaj(j, t).map((s) => (
                            <li key={s.ikona} className="flex items-center gap-1.5">
                              <span className="text-[#9b6b12]">
                                <Ikona ime={s.ikona} />
                              </span>
                              {s.tekst}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="flex shrink-0 flex-col justify-end gap-3 border-t border-[#eadcc5] pt-4 md:w-[200px] md:border-l md:border-t-0 md:pl-6 md:pt-0 md:text-right">
                        <div>
                          <p className="text-3xl font-black">{formatEur(locale, j.ukupno)}</p>
                          <p className="text-sm text-[#6f665a]">
                            {t.ukupno} · {mnozina(locale, noci, t.noci)}
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#9b6b12]">
                            {formatEur(locale, j.poNoci)} {t.poNoci}
                          </p>
                        </div>
                        <Link
                          href={`/rezervacije/nova?${q.toString()}`}
                          className="border border-[#caa870] bg-[#c79a57] px-6 py-3.5 text-center font-bold text-white transition hover:brightness-95"
                        >
                          {t.rezerviraj}
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {upit && rezultati.length === 0 && (
          <section className="mt-10 bg-white p-6 shadow-sm md:p-8">
            <h2 className="text-2xl font-bold md:text-3xl">{t.nemaSlobodnih}</h2>
            <p className="mt-2 text-[#6f665a]">{t.nemaSlobodnihPomoc}</p>

            <h3 className="mt-8 text-sm font-bold uppercase tracking-[0.2em] text-[#9b6b12]">{t.prijedlozi}</h3>
            {alternative.length > 0 ? (
              <ul className="mt-4 grid gap-3 md:grid-cols-3">
                {alternative.map((a) => {
                  const q = new URLSearchParams({ od: a.od, do: a.do, odrasli: String(odrasli), djeca: String(djeca) });
                  if (objekt) q.set("objekt", objekt);
                  return (
                    <li key={a.od}>
                      <Link
                        href={`/rezervacije/pretraga?${q.toString()}`}
                        className="block border border-[#e5d8c4] bg-[#f8f3ea] p-4 transition hover:border-[#c79a57]"
                      >
                        <span className="block font-bold">
                          {formatDatum(locale, a.od)} – {formatDatum(locale, a.do)}
                        </span>
                        <span className="mt-1 block text-sm text-[#6f665a]">
                          {mnozina(locale, a.brojJedinica, t.slobodnih)} · {t.odCijena(formatEur(locale, a.odCijena))}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-[#6f665a]">{t.bezPrijedloga}</p>
            )}
          </section>
        )}

        <p className="mt-10 text-center">
          <Link href={objekt ? `/kalendar?objekt=${objekt}` : "/kalendar"} className="font-bold text-[#9b6b12] underline-offset-4 hover:underline">
            {t.kalendarLink} →
          </Link>
        </p>
      </div>
    </main>
  );
}
