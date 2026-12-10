import { prisma } from "@/lib/prisma";
import { normalizeToNoon } from "@/lib/dates";
import { slobodniTermini } from "@/lib/zauzeca";

// Pretraga slobodnih jedinica za javnu stranicu /rezervacije/pretraga.
//
// Ista pravila kao kalendar i rezervacijski tok:
//  - zauzetost: slobodniTermini (lib/zauzeca.ts) = isti status whitelist,
//    ručne blokade i iCal blokade kao pronadiPreklapanja, normalizeToNoon,
//    smjena istog dana (odlazak = dolazak) NIJE sukob;
//  - cijena: za SVAKU noć mora postojati aktivni cjenik (datumOd ≤ noć ≤
//    datumDo, kao CalendarClient.findCjenik); ukupno = zbroj cijena noćenja;
//  - minimalni boravak: iz cjenika dana dolaska (kao CalendarClient);
//  - kapacitet: osnovni + dodatni ≥ odrasli + djeca.
// Vraća SAMO podatke o jedinicama — nikad gosta ni druge rezervacije.

export const OBJEKT_SLUG_NAZIV = {
  eva: "Apartments Eva",
  marty: "Luxury Apartments Marty",
  "house-art": "House Art",
} as const;

export type ObjektSlug = keyof typeof OBJEKT_SLUG_NAZIV;

export const MAX_NOCI = 60;
const DAN = 86_400_000;

export function jeObjektSlug(s: string | undefined): s is ObjektSlug {
  return !!s && s in OBJEKT_SLUG_NAZIV;
}

// "2027-07-03" → Date 12:00 UTC (konvencija smjene).
export function parsirajDatum(s: string | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00.000Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
}

export function isoDan(d: Date): string {
  return normalizeToNoon(d).toISOString().slice(0, 10);
}

export function brojNoci(od: Date, doD: Date): number {
  return Math.round((normalizeToNoon(doD).getTime() - normalizeToNoon(od).getTime()) / DAN);
}

type CjenikRed = { datumOd: Date; datumDo: Date; cijenaNocenja: number; minimalniBoravak: number };

// Cijena po noćima; null ako ijedna noć nema cjenik.
export function cijenaBoravka(cjenici: CjenikRed[], od: Date, noci: number) {
  const poNocima: number[] = [];
  for (let i = 0; i < noci; i++) {
    const dan = isoDan(new Date(od.getTime() + i * DAN));
    const c = cjenici.find((x) => isoDan(x.datumOd) <= dan && dan <= isoDan(x.datumDo));
    if (!c) return null;
    poNocima.push(c.cijenaNocenja);
  }
  const prviDan = isoDan(od);
  const prvi = cjenici.find((x) => isoDan(x.datumOd) <= prviDan && prviDan <= isoDan(x.datumDo));
  const ukupno = poNocima.reduce((a, b) => a + b, 0);
  return {
    ukupno: Math.round(ukupno * 100) / 100,
    poNoci: Math.round((ukupno / noci) * 100) / 100,
    minimalniBoravak: prvi?.minimalniBoravak ?? 2,
  };
}

export type SlobodnaJedinica = {
  jedinicaId: string;
  naziv: string;
  objektNaziv: string;
  objektSlug: ObjektSlug;
  osnovniKapacitet: number;
  dodatniKapacitet: number;
  brojSpavacihSoba: number | null;
  brojKupaona: number;
  sharedPool: boolean;
  oprema: string[];
  slike: string[];
  ukupno: number;
  poNoci: number;
};

export type Upit = { od: Date; do: Date; osoba: number; objekt?: ObjektSlug };

async function ucitajJedinice(od: Date, doD: Date) {
  const jedinice = await prisma.jedinica.findMany({
    where: { aktivna: true, objekt: { naziv: { in: Object.values(OBJEKT_SLUG_NAZIV) } } },
    select: {
      id: true,
      naziv: true,
      osnovniKapacitet: true,
      dodatniKapacitet: true,
      brojSpavacihSoba: true,
      brojKupaona: true,
      sharedPool: true,
      sortOrder: true,
      objekt: { select: { id: true, naziv: true } },
      oprema: { select: { oprema: { select: { naziv: true } } } },
      cjenici: {
        where: { aktivno: true, datumOd: { lte: doD }, datumDo: { gte: od } },
        select: { datumOd: true, datumDo: true, cijenaNocenja: true, minimalniBoravak: true },
        orderBy: { datumOd: "asc" },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { naziv: "asc" }],
  });
  return jedinice;
}

async function ucitajSlike(jedinice: { id: string; objekt: { id: string } }[]) {
  const slike = await prisma.slikaObjekta.findMany({
    where: {
      aktivna: true,
      OR: [
        { jedinicaId: { in: jedinice.map((j) => j.id) } },
        { objektId: { in: [...new Set(jedinice.map((j) => j.objekt.id))] } },
      ],
    },
    select: { url: true, jedinicaId: true, objektId: true, prikaziNaDashboardu: true, sortOrder: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  // Vlastite slike jedinice prve, pa dashboard slike objekta, pa ostale.
  return (j: { id: string; objekt: { id: string } }) => {
    const vlastite = slike.filter((s) => s.jedinicaId === j.id).map((s) => s.url);
    const objekta = slike
      .filter((s) => s.objektId === j.objekt.id && !s.jedinicaId)
      .sort((a, b) => Number(b.prikaziNaDashboardu) - Number(a.prikaziNaDashboardu))
      .map((s) => s.url);
    return [...new Set([...vlastite, ...objekta])].slice(0, 20);
  };
}

function slugZa(objektNaziv: string): ObjektSlug {
  return (Object.keys(OBJEKT_SLUG_NAZIV) as ObjektSlug[]).find((k) => OBJEKT_SLUG_NAZIV[k] === objektNaziv)!;
}

type Jedinice = Awaited<ReturnType<typeof ucitajJedinice>>;

// Kandidati (jedinica × termin) koji zadovoljavaju kapacitet, cjenik i min. boravak.
function kandidati(jedinice: Jedinice, termini: { od: Date; do: Date }[], osoba: number) {
  const out: { j: Jedinice[number]; od: Date; do: Date; ukupno: number; poNoci: number }[] = [];
  for (const t of termini) {
    const noci = brojNoci(t.od, t.do);
    for (const j of jedinice) {
      if (j.osnovniKapacitet + j.dodatniKapacitet < osoba) continue;
      const c = cijenaBoravka(j.cjenici, t.od, noci);
      if (!c || noci < c.minimalniBoravak) continue;
      out.push({ j, od: t.od, do: t.do, ukupno: c.ukupno, poNoci: c.poNoci });
    }
  }
  return out;
}

export async function pretrazi(upit: Upit): Promise<SlobodnaJedinica[]> {
  const jedinice = await ucitajJedinice(upit.od, upit.do);
  const k = kandidati(jedinice, [{ od: upit.od, do: upit.do }], upit.osoba);
  const slobodno = await slobodniTermini(k.map((x) => ({ jedinicaId: x.j.id, datumOd: x.od, datumDo: x.do })));
  const dostupni = k.filter((_, i) => slobodno[i]);
  const slikeZa = await ucitajSlike(dostupni.map((x) => x.j));

  return dostupni
    .map((x) => ({
      jedinicaId: x.j.id,
      naziv: x.j.naziv,
      objektNaziv: x.j.objekt.naziv,
      objektSlug: slugZa(x.j.objekt.naziv),
      osnovniKapacitet: x.j.osnovniKapacitet,
      dodatniKapacitet: x.j.dodatniKapacitet,
      brojSpavacihSoba: x.j.brojSpavacihSoba,
      brojKupaona: x.j.brojKupaona,
      sharedPool: x.j.sharedPool,
      oprema: x.j.oprema.map((o) => o.oprema.naziv),
      slike: slikeZa(x.j),
      ukupno: x.ukupno,
      poNoci: x.poNoci,
    }))
    .sort(
      (a, b) =>
        Number(b.objektSlug === upit.objekt) - Number(a.objektSlug === upit.objekt) || a.ukupno - b.ukupno,
    );
}

export type AlternativniTermin = { od: string; do: string; odCijena: number; brojJedinica: number };

// Najbliži slobodni termini iste duljine (pomak dolaska ±1…±maxPomak dana,
// bliži prvi; samo budući). Termin vrijedi ako je slobodna barem jedna jedinica.
export async function najbliziTermini(upit: Upit, koliko = 3, maxPomak = 45): Promise<AlternativniTermin[]> {
  const danas = normalizeToNoon(new Date());
  const pomaci: number[] = [];
  for (let p = 1; p <= maxPomak; p++) pomaci.push(p, -p);
  const termini = pomaci
    .map((p) => ({ od: new Date(upit.od.getTime() + p * DAN), do: new Date(upit.do.getTime() + p * DAN), p }))
    .filter((t) => t.od >= danas);
  if (termini.length === 0) return [];

  const minOd = new Date(Math.min(...termini.map((t) => t.od.getTime())));
  const maxDo = new Date(Math.max(...termini.map((t) => t.do.getTime())));
  const jedinice = await ucitajJedinice(minOd, maxDo);
  const k = kandidati(jedinice, termini, upit.osoba);
  const slobodno = await slobodniTermini(k.map((x) => ({ jedinicaId: x.j.id, datumOd: x.od, datumDo: x.do })));

  const poTerminu = new Map<string, { od: Date; do: Date; cijene: number[] }>();
  k.forEach((x, i) => {
    if (!slobodno[i]) return;
    const kljuc = isoDan(x.od);
    const t = poTerminu.get(kljuc) ?? { od: x.od, do: x.do, cijene: [] };
    t.cijene.push(x.ukupno);
    poTerminu.set(kljuc, t);
  });

  const out: AlternativniTermin[] = [];
  for (const t of termini) {
    const n = poTerminu.get(isoDan(t.od));
    if (!n) continue;
    out.push({ od: isoDan(n.od), do: isoDan(n.do), odCijena: Math.min(...n.cijene), brojJedinica: n.cijene.length });
    if (out.length >= koliko) break;
  }
  return out;
}
