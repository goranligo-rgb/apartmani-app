// Cjenik 2027 = cjenik 2026 + 7 %, zaokruženo PREMA GORE na 5 EUR.
//
//   node --env-file=.env scripts/cjenik-2027.mjs                      # DRY-RUN (ništa ne piše)
//   node --env-file=.env scripts/cjenik-2027.mjs --xlsx=pravila/x.xlsx # dry-run + Excel pregled
//   node --env-file=.env scripts/cjenik-2027.mjs --apply              # UPIS u bazu
//   ... --samo-aktivni   # kopiraj samo aktivne zapise 2026 (bez neaktivnih ostataka)
//
// Pravila:
//  - za SVAKI Cjenik zapis 2026 (datumOd u 2026) nastaje novi za 2027;
//    zapisi 2026 se ne diraju, ništa se ne briše;
//  - ako u bazi već postoji ijedan zapis koji zahvaća 2027 → STOP (exit 2);
//  - datumi: isti kalendarski datum i isto UTC vrijeme u 2027. Iznimka: ako
//    su SVI aktivni periodi 2026 smjena subota–subota, pomak na odgovarajuće
//    subote 2027 (+364 dana) — skripta to provjerava i ispisuje;
//  - jedino novčano polje u Cjenik je cijenaNocenja: ×1,07 pa
//    Math.ceil(x/5)*5, računano u cijelim centima (bez float grešaka:
//    500 × 1,07 = 535, ne 540);
//  - minimalniBoravak, bojaPerioda, aktivno, jedinicaId ostaju isti.
// Shema baze se ne mijenja.

import { PrismaClient } from "@prisma/client";
import * as XLSX from "xlsx";

const APPLY = process.argv.includes("--apply");
const SAMO_AKTIVNI = process.argv.includes("--samo-aktivni");
const xlsxArg = process.argv.find((a) => a.startsWith("--xlsx="));
const XLSX_PATH = xlsxArg ? xlsxArg.slice("--xlsx=".length) : null;

const OD_2026 = new Date(Date.UTC(2026, 0, 1));
const OD_2027 = new Date(Date.UTC(2027, 0, 1));

export function nova2027Cijena(cijena2026) {
  const centi = Math.round(cijena2026 * 100);
  // centi × 107 / 100 = novi iznos u centima; ceil na 500 centi (5 EUR).
  return Math.ceil((centi * 107) / 50000) * 5;
}

function isteDatum2027(d) {
  return new Date(
    Date.UTC(2027, d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()),
  );
}

const dan = (d) => ["ned", "pon", "uto", "sri", "čet", "pet", "sub"][d.getUTCDay()];
const iso = (d) => d.toISOString().slice(0, 10);

// Samoprovjera zaokruživanja (primjeri iz zadatka + float zamke).
// 100→107,00→110 · 105→112,35→115 · 500→535,00→535 (float bi dao 540) · 150→160,50→165
for (const [ulaz, izlaz] of [[100, 110], [105, 115], [500, 535], [150, 165], [110, 120], [6, 10]]) {
  const r = nova2027Cijena(ulaz);
  if (r !== izlaz) throw new Error(`Zaokruživanje: ${ulaz} → ${r}, očekivano ${izlaz}`);
}

// Ručni ispravci (odluka vlasnika 2026-12-10). Datumi su 2027.
// 1) Cijena perioda se NE kopira nego preuzima od susjednog aktivnog
//    perioda iste jedinice (prije; ako ga nema, poslije) — već u cijeni 2027.
const ISPRAVCI_CIJENE = [
  { jedinica: "Marty 1", od: "2027-05-28", do: "2027-05-31", razlog: "2026 je imao cijenu 10 EUR (greška)" },
];
// 2) Rupa bez aktivne cijene popunjava se novim zapisom: cijena, min. boravak
//    i boja od susjednog aktivnog perioda iste jedinice (isto pravilo).
const POPUNE_RUPA = [
  { jedinica: "Marty 2", od: "2027-05-04", do: "2027-05-27", razlog: "rupa bez aktivne cijene (i u 2026)" },
];

const opis = (p) => `${iso(p.od)}–${iso(p.do)}`;

// Susjedni aktivni period iste jedinice: najbliži koji završava prije `od`,
// inače najbliži koji počinje nakon `do`.
function susjed(plan, jedinicaId, od, do_, osim) {
  const ista = plan.filter((p) => p.aktivno && p.data.jedinicaId === jedinicaId && p !== osim);
  const prije = ista.filter((p) => p.do < od).sort((a, b) => b.do - a.do)[0];
  if (prije) return { p: prije, smjer: "prije" };
  const poslije = ista.filter((p) => p.od > do_).sort((a, b) => a.od - b.od)[0];
  if (poslije) return { p: poslije, smjer: "poslije" };
  throw new Error(`Nema susjednog aktivnog perioda za ${jedinicaId} ${iso(od)}–${iso(do_)}`);
}

const prisma = new PrismaClient();

try {
  const postoji2027 = await prisma.cjenik.count({
    where: { OR: [{ datumOd: { gte: OD_2027 } }, { datumDo: { gte: OD_2027 } }] },
  });

  if (postoji2027 > 0) {
    console.error(`STOP: u bazi već postoji ${postoji2027} cjenik zapisa koji zahvaćaju 2027. Ništa nije upisano.`);
    process.exitCode = 2;
  } else {
    const zapisi2026 = await prisma.cjenik.findMany({
      where: {
        datumOd: { gte: OD_2026, lt: OD_2027 },
        ...(SAMO_AKTIVNI ? { aktivno: true } : {}),
      },
      include: { jedinica: { select: { naziv: true, sortOrder: true, objekt: { select: { naziv: true } } } } },
    });

    zapisi2026.sort(
      (a, b) =>
        a.jedinica.objekt.naziv.localeCompare(b.jedinica.objekt.naziv) ||
        a.jedinica.sortOrder - b.jedinica.sortOrder ||
        a.jedinica.naziv.localeCompare(b.jedinica.naziv) ||
        a.datumOd - b.datumOd,
    );

    // Subota–subota? Gledaju se aktivni periodi (neaktivni su povijesni ostaci).
    const aktivni = zapisi2026.filter((z) => z.aktivno);
    const subotaSubota =
      aktivni.length > 0 &&
      aktivni.every((z) => z.datumOd.getUTCDay() === 6 && z.datumDo.getUTCDay() === 6);
    const nesubotni = aktivni.filter((z) => z.datumOd.getUTCDay() !== 6 || z.datumDo.getUTCDay() !== 6);

    const pomakDatuma = subotaSubota
      ? (d) => new Date(d.getTime() + 364 * 24 * 3600 * 1000) // ista subota u tjednu 2027
      : isteDatum2027;

    const plan = zapisi2026.map((z) => {
      const od = pomakDatuma(z.datumOd);
      const do_ = pomakDatuma(z.datumDo);
      const cijena = nova2027Cijena(z.cijenaNocenja);
      return {
        izvorId: z.id,
        objekt: z.jedinica.objekt.naziv,
        jedinica: z.jedinica.naziv,
        od2026: z.datumOd,
        do2026: z.datumDo,
        od,
        do: do_,
        cijena2026: z.cijenaNocenja,
        cijena2027: cijena,
        povecanje: Math.round(((cijena / z.cijenaNocenja - 1) * 100) * 100) / 100,
        minimalniBoravak: z.minimalniBoravak,
        bojaPerioda: z.bojaPerioda,
        aktivno: z.aktivno,
        data: {
          jedinicaId: z.jedinicaId,
          datumOd: od,
          datumDo: do_,
          cijenaNocenja: cijena,
          minimalniBoravak: z.minimalniBoravak,
          bojaPerioda: z.bojaPerioda,
          aktivno: z.aktivno,
        },
      };
    });

    // --- Ispravci (samo za aktivne zapise; neaktivni se ionako ne prikazuju) ---
    const napomene = [];

    for (const isp of ISPRAVCI_CIJENE) {
      const cilj = plan.filter(
        (p) => p.aktivno && p.jedinica === isp.jedinica && iso(p.od) === isp.od && iso(p.do) === isp.do,
      );
      if (cilj.length !== 1) throw new Error(`Ispravak cijene: očekivan 1 aktivan zapis ${isp.jedinica} ${isp.od}–${isp.do}, nađeno ${cilj.length}`);
      const p = cilj[0];
      const s = susjed(plan, p.data.jedinicaId, p.od, p.do, p);
      const stara = p.cijena2027;
      p.cijena2027 = s.p.cijena2027;
      p.data.cijenaNocenja = s.p.cijena2027;
      p.povecanje = Math.round(((p.cijena2027 / p.cijena2026 - 1) * 100) * 100) / 100;
      p.napomena = `ISPRAVAK: ${isp.razlog}; 2026 ${p.cijena2026} EUR → (formula ${stara}) → ${p.cijena2027} EUR iz susjeda ${s.smjer} ${opis(s.p)}`;
      napomene.push(`${p.jedinica} ${opis(p)}: ${p.napomena}`);
    }

    for (const pop of POPUNE_RUPA) {
      const od = new Date(`${pop.od}T12:00:00.000Z`);
      const do_ = new Date(`${pop.do}T12:00:00.000Z`);
      const izJedinice = plan.find((p) => p.jedinica === pop.jedinica);
      if (!izJedinice) throw new Error(`Popuna rupe: jedinica ${pop.jedinica} nije u planu`);
      const jedinicaId = izJedinice.data.jedinicaId;

      const preklapanje = plan.filter(
        (p) => p.aktivno && p.data.jedinicaId === jedinicaId && p.od <= do_ && p.do >= od,
      );
      if (preklapanje.length > 0) throw new Error(`Popuna rupe ${pop.jedinica} ${pop.od}–${pop.do} se preklapa s ${preklapanje.map(opis).join(", ")}`);

      const s = susjed(plan, jedinicaId, od, do_);
      const novi = {
        izvorId: null,
        objekt: izJedinice.objekt,
        jedinica: pop.jedinica,
        od2026: null,
        do2026: null,
        od,
        do: do_,
        cijena2026: null,
        cijena2027: s.p.cijena2027,
        povecanje: null,
        minimalniBoravak: s.p.minimalniBoravak,
        bojaPerioda: s.p.bojaPerioda,
        aktivno: true,
        napomena: `NOVI ZAPIS: ${pop.razlog}; ${s.p.cijena2027} EUR i min. ${s.p.minimalniBoravak} iz susjeda ${s.smjer} ${opis(s.p)}`,
        data: {
          jedinicaId,
          datumOd: od,
          datumDo: do_,
          cijenaNocenja: s.p.cijena2027,
          minimalniBoravak: s.p.minimalniBoravak,
          bojaPerioda: s.p.bojaPerioda,
          aktivno: true,
        },
      };
      plan.push(novi);
      napomene.push(`${pop.jedinica} ${opis(novi)}: ${novi.napomena}`);
    }

    plan.sort(
      (a, b) =>
        a.objekt.localeCompare(b.objekt) ||
        a.jedinica.localeCompare(b.jedinica, "hr", { numeric: true }) ||
        a.od - b.od,
    );

    console.log(`Zapisa 2026: ${zapisi2026.length} (aktivnih ${aktivni.length}, neaktivnih ${zapisi2026.length - aktivni.length})`);
    console.log(
      subotaSubota
        ? "Periodi su subota–subota → pomaknuti na odgovarajuće subote 2027 (+364 dana)."
        : `Periodi NISU subota–subota (${nesubotni.length}/${aktivni.length} aktivnih ne počinje i završava subotom) → isti kalendarski datumi u 2027.`,
    );

    const poObjektu = {};
    for (const p of plan) {
      poObjektu[p.objekt] ??= { ukupno: 0, aktivno: 0 };
      poObjektu[p.objekt].ukupno++;
      if (p.aktivno) poObjektu[p.objekt].aktivno++;
    }
    console.log("Po objektu:", JSON.stringify(poObjektu));

    for (const p of plan) {
      console.log(
        [
          p.objekt.padEnd(24),
          p.jedinica.padEnd(10),
          `${iso(p.od)} ${dan(p.od)}`,
          `${iso(p.do)} ${dan(p.do)}`,
          String(p.cijena2026 ?? "-").padStart(5),
          "→",
          String(p.cijena2027).padStart(5),
          (p.povecanje === null ? "-" : `+${p.povecanje}%`).padStart(8),
          `min ${p.minimalniBoravak}`,
          p.aktivno ? "" : "(neaktivno)",
          p.napomena ? "← " + p.napomena.split(";")[0] : "",
        ].join(" | "),
      );
    }

    if (XLSX_PATH) {
      const redovi = plan.map((p) => ({
        objekt: p.objekt,
        jedinica: p.jedinica,
        od: iso(p.od),
        do: iso(p.do),
        "cijena 2026": p.cijena2026,
        "cijena 2027": p.cijena2027,
        "povecanje %": p.povecanje,
        "min. boravak": p.minimalniBoravak,
        aktivno: p.aktivno ? "da" : "ne",
        "boja perioda": p.bojaPerioda,
        "od 2026": p.od2026 ? iso(p.od2026) : "",
        "do 2026": p.do2026 ? iso(p.do2026) : "",
        napomena: p.napomena ?? "",
      }));
      const sazetak = Object.entries(poObjektu).map(([objekt, v]) => ({
        objekt,
        "broj zapisa": v.ukupno,
        "od toga aktivnih": v.aktivno,
      }));
      sazetak.push({
        objekt: "UKUPNO",
        "broj zapisa": plan.length,
        "od toga aktivnih": plan.filter((p) => p.aktivno).length,
      });

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(redovi);
      ws["!cols"] = [24, 12, 11, 11, 11, 11, 11, 12, 8, 13, 11, 11, 90].map((wch) => ({ wch }));
      ws["!autofilter"] = { ref: ws["!ref"] };
      XLSX.utils.book_append_sheet(wb, ws, "Cjenik 2027");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sazetak), "Po objektu");
      XLSX.writeFile(wb, XLSX_PATH);
      console.log(`Excel: ${XLSX_PATH}`);
    }

    if (napomene.length) {
      console.log("\nISPRAVCI:");
      for (const n of napomene) console.log("  - " + n);
    }

    if (!APPLY) {
      console.log(`\nDRY-RUN: ništa nije upisano. Za upis ${plan.length} zapisa pokreni s --apply.`);
    } else {
      const rez = await prisma.$transaction(async (tx) => {
        // Ponovna provjera unutar transakcije (zaštita od dvostrukog pokretanja).
        const jos = await tx.cjenik.count({
          where: { OR: [{ datumOd: { gte: OD_2027 } }, { datumDo: { gte: OD_2027 } }] },
        });
        if (jos > 0) throw new Error(`U međuvremenu se pojavilo ${jos} zapisa za 2027 — prekid.`);
        return tx.cjenik.createMany({ data: plan.map((p) => p.data) });
      });
      console.log(`\nUPISANO: ${rez.count} novih cjenik zapisa za 2027.`);
    }
  }
} finally {
  await prisma.$disconnect();
}
