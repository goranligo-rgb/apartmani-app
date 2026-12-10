import { prisma } from "@/lib/prisma";
import { slobodniTermini } from "@/lib/zauzeca";
import { OBJEKT_SLUG_NAZIV, isoDan, parsirajDatum, type ObjektSlug } from "@/lib/pretraga";

// Dostupnost po danima za date picker u pretrazi. Ista pravila kao pretraga:
// cjenik (aktivno, datumOd ≤ noć ≤ datumDo) i zauzetost kroz slobodniTermini
// (isti statusi, ručne i iCal blokade, smjena istog dana nije sukob).
// Za svaku noć: 0 = izvan sezone (nijedna jedinica nema cijenu),
// 1 = zauzeto (ima cijenu, ali nijedna jedinica nije slobodna),
// 2 = slobodno (barem jedna jedinica slobodna i s cijenom).
// Vraća samo stanje dana — nikad goste ni rezervacije.

export type DostupnostDani = {
  od: string; // prvi dan (danas, Europe/Zagreb)
  s: number[]; // stanje po danu
  c: (number | null)[]; // najniža cijena slobodne jedinice
  m: (number | null)[]; // najmanji minimalni boravak za dolazak tog dana
};

const DAN = 86_400_000;
const MAX_DANA = 760;

function danasZagreb(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zagreb" }).format(new Date());
}

export async function dostupnostPoDanima(objekt?: ObjektSlug): Promise<DostupnostDani> {
  const odIso = danasZagreb();
  const od = parsirajDatum(odIso)!;

  const jedinice = await prisma.jedinica.findMany({
    where: {
      aktivna: true,
      objekt: { naziv: objekt ? OBJEKT_SLUG_NAZIV[objekt] : { in: Object.values(OBJEKT_SLUG_NAZIV) } },
    },
    select: {
      id: true,
      cjenici: {
        where: { aktivno: true, datumDo: { gte: od } },
        select: { datumOd: true, datumDo: true, cijenaNocenja: true, minimalniBoravak: true },
        orderBy: { datumOd: "asc" },
      },
    },
  });

  const zadnji = Math.max(od.getTime(), ...jedinice.flatMap((j) => j.cjenici.map((c) => c.datumDo.getTime())));
  const brojDana = Math.min(MAX_DANA, Math.round((zadnji - od.getTime()) / DAN) + 1);

  // Noći s cijenom po jedinici → termini za skupnu provjeru zauzetosti.
  const termini: { jedinicaId: string; datumOd: Date; datumDo: Date; dan: number; cijena: number; min: number }[] = [];
  for (const j of jedinice) {
    for (let i = 0; i < brojDana; i++) {
      const d = new Date(od.getTime() + i * DAN);
      const iso = isoDan(d);
      const c = j.cjenici.find((x) => isoDan(x.datumOd) <= iso && iso <= isoDan(x.datumDo));
      if (!c) continue;
      termini.push({ jedinicaId: j.id, datumOd: d, datumDo: new Date(d.getTime() + DAN), dan: i, cijena: c.cijenaNocenja, min: c.minimalniBoravak });
    }
  }
  const slobodni = await slobodniTermini(termini);

  const s = Array<number>(brojDana).fill(0);
  const c = Array<number | null>(brojDana).fill(null);
  const m = Array<number | null>(brojDana).fill(null);
  termini.forEach((t, k) => {
    if (slobodni[k]) {
      s[t.dan] = 2;
      c[t.dan] = c[t.dan] === null ? t.cijena : Math.min(c[t.dan]!, t.cijena);
      m[t.dan] = m[t.dan] === null ? t.min : Math.min(m[t.dan]!, t.min);
    } else if (s[t.dan] === 0) {
      s[t.dan] = 1;
    }
  });

  return { od: odIso, s, c, m };
}
