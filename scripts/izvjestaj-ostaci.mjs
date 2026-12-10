// READ-ONLY izvještaj nenaplaćenih ostataka. Ništa ne upisuje.
//
//   node --env-file=.env scripts/izvjestaj-ostaci.mjs [--xlsx=pravila/nenaplaceni-ostaci.xlsx]
//
// Za svaku rezervaciju koja nije UPIT/OTKAZANO/OBRISANO:
//   ukupno       = Rezervacija.iznosUkupno (isto kao cron/ostatak)
//   placenoPolje = Rezervacija.iznosPlaceno (iz toga cron računa ostatak)
//   placenoStvarno = zbroj Placanje.iznos sa statusom PLACENO
//   ostatak      = ukupno − placenoPolje
// U izvještaj ide rezervacija s ostatkom > 0,01 € ILI s nesuglasjem
// (polje vs. stvarne uplate, status PLACENO a ostatak > 0 …).
// Booking/Airbnb naplaćuju sami — izdvojeni su u stupcu "izvor".

import { PrismaClient } from "@prisma/client";
import * as XLSX from "xlsx";

const prisma = new PrismaClient();
const xlsxArg = process.argv.find((a) => a.startsWith("--xlsx="));
const XLSX_PATH = xlsxArg ? xlsxArg.slice("--xlsx=".length) : null;

const r2 = (n) => Math.round(Number(n || 0) * 100) / 100;
const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

const danas = new Date();
danas.setUTCHours(0, 0, 0, 0);

try {
  const rez = await prisma.rezervacija.findMany({
    where: { status: { notIn: ["UPIT", "OTKAZANO", "OBRISANO"] } },
    select: {
      id: true,
      status: true,
      izvor: true,
      datumOd: true,
      datumDo: true,
      iznosUkupno: true,
      dogovoreniIznos: true,
      iznosPlaceno: true,
      iznosOstatka: true,
      rokUplateOstatka: true,
      zadnjiPodsjetnikOstatkaAt: true,
      gost: { select: { ime: true, prezime: true } },
      jedinica: { select: { naziv: true, objekt: { select: { naziv: true } } } },
      placanja: { select: { tip: true, status: true, iznos: true } },
      emailovi: { where: { tip: "ZAHTJEV_OSTATAK" }, select: { status: true, createdAt: true } },
    },
    orderBy: { datumOd: "asc" },
  });

  const redovi = [];
  for (const r of rez) {
    const ukupno = r2(r.iznosUkupno);
    const placenoPolje = r2(r.iznosPlaceno);
    const placenoStvarno = r2(
      r.placanja.filter((p) => p.status === "PLACENO").reduce((s, p) => s + p.iznos, 0),
    );
    const ostatak = r2(ukupno - placenoPolje);
    const otvoreniZahtjevi = r.placanja.filter((p) =>
      ["CEKA_PLACANJE", "ZAHTJEV_POSLAN"].includes(p.status),
    );

    const napomene = [];
    const ota = ["BOOKING", "AIRBNB"].includes(r.izvor);
    // OTA naplaćuje sama → iznosPlaceno bez Placanje zapisa je očekivano.
    if (!ota && Math.abs(placenoPolje - placenoStvarno) > 0.01)
      napomene.push(`iznosPlaceno ${placenoPolje} ≠ uplate PLACENO ${placenoStvarno}`);
    if (r.status === "PLACENO" && ostatak > 0.01) napomene.push("status PLACENO, a ostatak > 0");
    if (r.iznosOstatka != null && Math.abs(r2(r.iznosOstatka) - Math.max(ostatak, 0)) > 0.01)
      napomene.push(`polje iznosOstatka ${r2(r.iznosOstatka)}`);
    if (r.dogovoreniIznos != null && Math.abs(r2(r.dogovoreniIznos) - ukupno) > 0.01)
      napomene.push(`dogovoreniIznos ${r2(r.dogovoreniIznos)} ≠ iznosUkupno`);
    if (ostatak > 0.01 && !["POTVRDENO", "CEKA_OSTATAK"].includes(r.status) && new Date(r.datumOd) >= danas)
      napomene.push(`status ${r.status}: cron/ostatak šalje podsjetnik samo za POTVRDENO/CEKA_OSTATAK`);
    if (ostatak < -0.01) napomene.push("preplaćeno");

    if (ostatak <= 0.01 && napomene.length === 0) continue;

    const prosla = new Date(r.datumDo) < danas;
    const uTijeku = !prosla && new Date(r.datumOd) <= danas;
    redovi.push({
      objekt: r.jedinica.objekt.naziv,
      jedinica: r.jedinica.naziv,
      gost: [r.gost?.ime, r.gost?.prezime].filter(Boolean).join(" "),
      izvor: r.izvor,
      status: r.status,
      od: iso(r.datumOd),
      do: iso(r.datumDo),
      faza: prosla ? "ZAVRSEN BORAVAK" : uTijeku ? "U TIJEKU" : "BUDUCA",
      ukupno,
      "placeno (polje)": placenoPolje,
      "placeno (uplate)": placenoStvarno,
      ostatak,
      "rok ostatka": iso(r.rokUplateOstatka),
      "podsjetnik poslan": r.emailovi.length
        ? r.emailovi.map((e) => `${iso(e.createdAt)} ${e.status}`).join("; ")
        : "",
      "otvoreni zahtjevi": otvoreniZahtjevi.map((p) => `${p.tip} ${r2(p.iznos)}`).join("; "),
      napomena: napomene.join(" | "),
      id: r.id,
    });
  }

  const grupe = {};
  for (const x of redovi) {
    const k = `${x.faza} / ${["BOOKING", "AIRBNB"].includes(x.izvor) ? "OTA" : "vlastita naplata"}`;
    grupe[k] ??= { broj: 0, ostatak: 0 };
    grupe[k].broj++;
    grupe[k].ostatak = r2(grupe[k].ostatak + Math.max(x.ostatak, 0));
  }

  console.log(`Pregledano rezervacija: ${rez.length}; u izvještaju: ${redovi.length}`);
  console.table(grupe);
  for (const x of redovi) {
    console.log(
      [x.faza.padEnd(15), x.objekt.padEnd(24), x.jedinica.padEnd(10), x.izvor.padEnd(12), x.status.padEnd(15),
       `${x.od}→${x.do}`, `ukupno ${x.ukupno}`, `plac ${x["placeno (polje)"]}/${x["placeno (uplate)"]}`,
       `ostatak ${x.ostatak}`, x.napomena].join(" | "),
    );
  }

  if (XLSX_PATH) {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(redovi), "Ostaci");
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(Object.entries(grupe).map(([k, v]) => ({ grupa: k, ...v }))),
      "Sazetak",
    );
    XLSX.writeFile(wb, XLSX_PATH);
    console.log(`Excel: ${XLSX_PATH}`);
  }
} finally {
  await prisma.$disconnect();
}
