import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";

// Pravila privatnosti i kolačići: pravila/pravila-privatnosti-i-kolacici-XX.md
// (XX = HR, EN, …). Prvi dio (prije retka "---") = privatnost, drugi = kolačići.
// Placeholderi:
//   [DATUM OBJAVE]                       → datum builda (next.config.ts env DATUM_OBJAVE), format po jeziku
//   [OIB-EVA] / [OIB-MARTY] / [OIB-HOUSEART] → Objekt.oibZaRacun (isti izvor kao /admin/racuni/postavke)
// Datoteke se na Vercel prenose preko outputFileTracingIncludes (next.config.ts).

export type PravniDio = "privatnost" | "kolacici";

const OIB_PLACEHOLDERI: Record<string, string> = {
  "[OIB-EVA]": "Apartments Eva",
  "[OIB-MARTY]": "Luxury Apartments Marty",
  "[OIB-HOUSEART]": "House Art",
};

function datumObjave(locale: string): string {
  const iso = process.env.DATUM_OBJAVE;
  const d = iso ? new Date(iso) : new Date();
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "Europe/Zagreb",
  }).format(d);
}

export async function procitajPravniTekst(locale: string, dio: PravniDio): Promise<string> {
  const datoteka = path.join(
    process.cwd(),
    "pravila",
    `pravila-privatnosti-i-kolacici-${locale.toUpperCase()}.md`,
  );
  const cijeli = await readFile(datoteka, "utf8");

  // Razdjelnik je redak koji sadrži SAMO "---" (ne |---| u tablicama).
  const dijelovi = cijeli.replace(/\r\n/g, "\n").split(/\n---\n/);
  if (dijelovi.length !== 2) {
    throw new Error(`${datoteka}: očekivana 2 dijela odvojena s "---", nađeno ${dijelovi.length}`);
  }

  let tekst = (dio === "privatnost" ? dijelovi[0] : dijelovi[1]).trim();

  const objekti = await prisma.objekt.findMany({
    where: { naziv: { in: Object.values(OIB_PLACEHOLDERI) } },
    select: { naziv: true, oibZaRacun: true },
  });

  for (const [placeholder, naziv] of Object.entries(OIB_PLACEHOLDERI)) {
    const oib = objekti.find((o) => o.naziv === naziv)?.oibZaRacun?.trim();
    if (!oib) console.error(`PRAVNI TEKST: nema OIB-a za "${naziv}" (${placeholder})`);
    tekst = tekst.split(placeholder).join(oib || "—");
  }

  return tekst.split("[DATUM OBJAVE]").join(datumObjave(locale));
}
