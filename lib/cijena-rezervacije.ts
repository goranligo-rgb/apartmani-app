import { prisma } from "@/lib/prisma";
import { brojNoci, cijenaBoravka, isoDan, parsirajDatum } from "@/lib/pretraga";

// Cijena web rezervacije — UVIJEK se računa na serveru, nikad iz URL-a ili
// forme. Isti izvor i ista pravila kao pretraga i kalendar:
//  - obična rezervacija: aktivni cjenik jedinice za svaku noć (cijenaBoravka),
//    minimalni boravak iz cjenika dana dolaska;
//  - posebna prilika (akcijaId): cijena iz tablice Akcija, uz točno poklapanje
//    jedinice i termina.

export type CijenaRezultat =
  | { ok: true; ukupno: number; noci: number; izvor: "cjenik" | "akcija" }
  | { ok: false; razlog: "datum" | "cjenik" | "minBoravak" | "akcija"; minimalniBoravak?: number };

export async function izracunajCijenuRezervacije(p: {
  jedinicaId: string;
  datumOd: string; // "YYYY-MM-DD"
  datumDo: string;
  akcijaId?: string | null;
}): Promise<CijenaRezultat> {
  const od = parsirajDatum(p.datumOd);
  const doD = parsirajDatum(p.datumDo);
  if (!p.jedinicaId || !od || !doD) return { ok: false, razlog: "datum" };
  const noci = brojNoci(od, doD);
  if (noci <= 0) return { ok: false, razlog: "datum" };

  if (p.akcijaId) {
    const a = await prisma.akcija.findUnique({ where: { id: p.akcijaId } });
    const cijena = Number(a?.cijenaUkupno || 0);
    if (
      !a ||
      !a.aktivna ||
      !a.prikaziNaWebu ||
      a.jedinicaId !== p.jedinicaId ||
      isoDan(a.datumOd) !== isoDan(od) ||
      isoDan(a.datumDo) !== isoDan(doD) ||
      !Number.isFinite(cijena) ||
      cijena <= 0
    ) {
      return { ok: false, razlog: "akcija" };
    }
    return { ok: true, ukupno: Math.round(cijena * 100) / 100, noci, izvor: "akcija" };
  }

  const cjenici = await prisma.cjenik.findMany({
    where: { jedinicaId: p.jedinicaId, aktivno: true, datumOd: { lte: doD }, datumDo: { gte: od } },
    select: { datumOd: true, datumDo: true, cijenaNocenja: true, minimalniBoravak: true },
    orderBy: { datumOd: "asc" },
  });
  const c = cijenaBoravka(cjenici, od, noci);
  if (!c || c.ukupno <= 0) return { ok: false, razlog: "cjenik" };
  if (noci < c.minimalniBoravak) return { ok: false, razlog: "minBoravak", minimalniBoravak: c.minimalniBoravak };
  return { ok: true, ukupno: c.ukupno, noci, izvor: "cjenik" };
}

// Iznos potvrde (akontacija ili puni iznos ako je dolazak blizu) — ista
// formula kao dosad na /rezervacije/pregled.
export function iznosPotvrde(ukupno: number, postotakAkontacije: number | null | undefined, danaDoDolaska: number, pragPuneNaplate: number) {
  if (danaDoDolaska <= pragPuneNaplate) return ukupno;
  const postotak = Number(postotakAkontacije ?? 30);
  return Number(((ukupno * postotak) / 100).toFixed(2));
}
