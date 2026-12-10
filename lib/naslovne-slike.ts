import sharp from "sharp";
import { prisma } from "@/lib/prisma";

// Naslovne slike: admin (/admin/naslovne-slike) bira koja slika iz galerije
// (SlikaObjekta) ide na koje mjesto. Spremljeno u PostavkaStranice kao
// kljuc → [id slike, ...] (redoslijed = prikaz).
// Prazno mjesto (ili slika obrisana / deaktivirana) = dosadašnje ponašanje.

export type Mjesto = {
  kljuc: string;
  naziv: string;
  opis: string;
  max: number;
  vodoravno: boolean; // upozori ako je slika uspravna
  hero: boolean; // upozori ako je uža od 1600 px
  objekt?: "Apartments Eva" | "Luxury Apartments Marty" | "House Art"; // za upload i filter
};

export const OBJEKT_SLUG = {
  eva: "Apartments Eva",
  marty: "Luxury Apartments Marty",
  "house-art": "House Art",
} as const;

export const K = {
  pocetnaHero: "slike.pocetna.hero",
  rezervacijeHero: "slike.rezervacije.hero",
  objektHero: (slug: keyof typeof OBJEKT_SLUG) => `slike.objekt.${slug}.hero`,
  kartica: (slug: keyof typeof OBJEKT_SLUG) => `slike.pocetna.kartica.${slug}`,
  jedinica: (id: string) => `slike.kalendar.jedinica.${id}`,
  oNama: "slike.onama",
  vino: "slike.vino",
  og: "slike.og",
};

export function osnovnaMjesta(): Mjesto[] {
  const objekti = Object.entries(OBJEKT_SLUG) as [keyof typeof OBJEKT_SLUG, (typeof OBJEKT_SLUG)[keyof typeof OBJEKT_SLUG]][];
  return [
    { kljuc: K.pocetnaHero, naziv: "Početna — hero", opis: "Slideshow na vrhu početne (do 4, redom).", max: 4, vodoravno: true, hero: true },
    { kljuc: K.rezervacijeHero, naziv: "Stranice rezervacije — hero", opis: "Kalendar, pretraga, nova rezervacija, pregled.", max: 1, vodoravno: true, hero: true },
    ...objekti.map(([slug, naziv]) => ({
      kljuc: K.objektHero(slug), naziv: `${naziv} — hero objekta`, opis: "Slideshow na vrhu stranice objekta (do 4).", max: 4, vodoravno: true, hero: true, objekt: naziv,
    })),
    ...objekti.map(([slug, naziv]) => ({
      kljuc: K.kartica(slug), naziv: `Kartica na početnoj — ${naziv}`, opis: "Fotografija na vrhu kartice objekta.", max: 1, vodoravno: true, hero: false, objekt: naziv,
    })),
    { kljuc: K.oNama, naziv: "O nama", opis: "Fotografija uz tekst O nama (prikazuje se kad sekcija postoji na stranici).", max: 1, vodoravno: false, hero: false },
    { kljuc: K.vino, naziv: "Vino / doživljaji", opis: "Glavna fotografija sekcije Od vinograda do mora i bloka 01 Vino na Doživljajima.", max: 1, vodoravno: false, hero: false },
    { kljuc: K.og, naziv: "og:image — dijeljenje", opis: "Slika kad se link stranice dijeli (WhatsApp, Facebook…). Najbolje vodoravna, 1200×630 ili veća.", max: 1, vodoravno: true, hero: false },
  ];
}

function jeNizStringova(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

/** Spremljeni ID-jevi po ključu (bez provjere postoje li slike). */
export async function ucitajIdjeve(kljucevi?: string[]): Promise<Record<string, string[]>> {
  const redovi = await prisma.postavkaStranice.findMany({
    where: kljucevi ? { kljuc: { in: kljucevi } } : { kljuc: { startsWith: "slike." } },
  });
  return Object.fromEntries(redovi.map((r) => [r.kljuc, jeNizStringova(r.vrijednost) ? r.vrijednost : []]));
}

/** URL-ovi za mjesta, redom; samo aktivne slike. Prazan niz = koristi fallback. */
export async function naslovneSlike(kljucevi: string[]): Promise<Record<string, string[]>> {
  try {
    const idjevi = await ucitajIdjeve(kljucevi);
    const sviId = [...new Set(Object.values(idjevi).flat())];
    const slike = sviId.length
      ? await prisma.slikaObjekta.findMany({ where: { id: { in: sviId }, aktivna: true }, select: { id: true, url: true } })
      : [];
    const url = new Map(slike.map((s) => [s.id, s.url]));
    return Object.fromEntries(
      kljucevi.map((k) => [k, (idjevi[k] ?? []).map((id) => url.get(id)).filter((u): u is string => !!u)]),
    );
  } catch (e) {
    // Postavke nikad ne smiju srušiti javnu stranicu.
    console.error("NASLOVNE SLIKE:", e);
    return Object.fromEntries(kljucevi.map((k) => [k, []]));
  }
}

export async function naslovnaSlika(kljuc: string): Promise<string | null> {
  return (await naslovneSlike([kljuc]))[kljuc][0] ?? null;
}

// Dimenzije (za upozorenja u adminu): čita se samo početak datoteke.
const dimCache = new Map<string, { w: number; h: number } | null>();

async function dimenzije(url: string): Promise<{ w: number; h: number } | null> {
  if (dimCache.has(url)) return dimCache.get(url)!;
  let r: { w: number; h: number } | null = null;
  for (const raspon of [262143, 2097151]) {
    try {
      const res = await fetch(url, { headers: { Range: `bytes=0-${raspon}` }, signal: AbortSignal.timeout(15000) });
      const m = await sharp(Buffer.from(await res.arrayBuffer()), { failOn: "none" }).metadata();
      if (m.width && m.height) {
        const okrenuta = (m.orientation ?? 1) >= 5; // EXIF rotacija 90°
        r = okrenuta ? { w: m.height, h: m.width } : { w: m.width, h: m.height };
        break;
      }
    } catch {
      /* pokušaj s većim rasponom */
    }
  }
  dimCache.set(url, r);
  return r;
}

export async function dimenzijeSlika(urlovi: string[]): Promise<Record<string, { w: number; h: number } | null>> {
  const out: Record<string, { w: number; h: number } | null> = {};
  const red = [...urlovi];
  await Promise.all(
    Array.from({ length: 12 }, async () => {
      for (let u = red.shift(); u; u = red.shift()) out[u] = await dimenzije(u);
    }),
  );
  return out;
}
