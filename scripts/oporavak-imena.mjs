// Oporavak imena gostiju prepisanih upsertom po emailu (zadatak B3).
//
//   node --env-file=.env scripts/oporavak-imena.mjs [--xlsx=pravila/oporavak-imena.xlsx]
//        → READ-ONLY analiza: gosti s >1 rezervacijom, ime iz izvora po rezervaciji
//   ... --apply   → (tek nakon SQL koraka 1) backfill Rezervacija.gostIme/gostPrezime/
//                   gostTelefon za SVE rezervacije: snimak s Gosta, osim gdje izvor
//                   JASNO pokazuje drugo ime (prijedlog UPISI). Backup prije upisa.
//
// Izvori imena po rezervaciji:
//   EMAIL  — pozdrav u spremljenom HTML-u maila (EmailLog.sadrzaj): "Poštovani X," …
//   PROMJENA — RezervacijaPromjena.noviPodaci/stariPodaci s ime/prezime
//   STRIPE — Checkout Session customer_details.name (Placanje.providerId cs_…)
// Prijedlog:
//   ZADRZI   — nema izvora ili svi izvori = sadašnje ime
//   UPISI    — svi izvori (≥1) slažu se oko istog imena ≠ sadašnje
//   NESIGURNO — izvori se ne slažu međusobno → samo oznaka, ne pogađa se

import { PrismaClient } from "@prisma/client";
import Stripe from "stripe";
import * as XLSX from "xlsx";
import { writeFileSync, existsSync } from "node:fs";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const xlsxArg = process.argv.find((a) => a.startsWith("--xlsx="));
const XLSX_PATH = xlsxArg ? xlsxArg.slice(7) : null;
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

export const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const POZDRAV = /(?:Poštovani|Poštovana|Dear|Sehr geehrte\/r|Sehr geehrte|Sehr geehrter|Gentile|Kedves|Szanowny|Vážený|Hallo|Hello)\s+([^,<\n]{2,60}?)\s*[,<]/i;

function imeIzHtml(html) {
  const m = String(html || "").replace(/&nbsp;/g, " ").match(POZDRAV);
  if (!m) return null;
  const ime = m[1].replace(/<[^>]*>/g, "").trim();
  if (!ime || /^(goste|gost|guest|gast|poštovani gost)$/i.test(ime)) return null;
  return ime;
}

function imeIzJsona(s) {
  try {
    const o = JSON.parse(s || "null");
    if (o && typeof o === "object" && (o.ime || o.prezime))
      return [o.ime, o.prezime].filter(Boolean).join(" ").trim() || null;
  } catch {}
  return null;
}

// Izvor "pokazuje" ime ako je ime iz izvora sadržano u punom imenu (ili obrnuto)
// — mailovi često imaju samo ime bez prezimena.
const slaze = (a, b) => {
  const x = norm(a), y = norm(b);
  return !!x && !!y && (x === y || x.startsWith(y + " ") || y.startsWith(x + " ") || x.split(" ")[0] === y.split(" ")[0]);
};

try {
  const gosti = await prisma.gost.findMany({
    where: { rezervacije: { some: {} } },
    select: {
      id: true, ime: true, prezime: true, telefon: true, email: true,
      rezervacije: {
        select: {
          id: true, datumOd: true, izvor: true, status: true,
          jedinica: { select: { naziv: true } },
          emailovi: { select: { sadrzaj: true, tip: true, createdAt: true } },
          promjene: { select: { noviPodaci: true, stariPodaci: true, tip: true } },
          placanja: { select: { provider: true, providerId: true } },
        },
      },
    },
  });

  const redovi = [];
  const odluke = new Map(); // rezervacijaId → { ime, prezime } za UPISI

  for (const g of gosti) {
    const sadasnje = [g.ime, g.prezime].filter(Boolean).join(" ");
    const analiziraj = g.rezervacije.length > 1;

    for (const r of g.rezervacije) {
      if (!analiziraj) continue;
      const izvori = [];
      for (const e of r.emailovi) {
        const ime = imeIzHtml(e.sadrzaj);
        if (ime) izvori.push({ izvor: `EMAIL ${e.tip} ${e.createdAt.toISOString().slice(0, 10)}`, ime });
      }
      for (const pr of r.promjene) {
        for (const k of ["stariPodaci", "noviPodaci"]) {
          const ime = imeIzJsona(pr[k]);
          if (ime) izvori.push({ izvor: `PROMJENA ${pr.tip} (${k})`, ime });
        }
      }
      if (stripe) {
        for (const pl of r.placanja) {
          if (pl.provider === "STRIPE" && pl.providerId?.startsWith("cs_")) {
            try {
              const s = await stripe.checkout.sessions.retrieve(pl.providerId);
              const ime = s.customer_details?.name;
              if (ime) izvori.push({ izvor: "STRIPE checkout", ime });
            } catch {}
          }
        }
      }

      // Izvori "stari" podaci promjena mogu nositi ime ranijeg gosta — svejedno su
      // dokaz; odluka gleda slažu li se svi izvori.
      const razliciti = izvori.filter((x) => !slaze(x.ime, sadasnje));
      let prijedlog = "ZADRZI";
      let novo = "";
      if (razliciti.length > 0) {
        const prvi = razliciti[0].ime;
        const sviIsti = izvori.every((x) => slaze(x.ime, prvi));
        if (sviIsti) {
          prijedlog = "UPISI";
          // najduži zapis (ime + prezime) među izvorima
          novo = izvori.map((x) => x.ime).sort((a, b) => b.length - a.length)[0];
        } else {
          prijedlog = "NESIGURNO";
        }
      }
      if (prijedlog === "UPISI") {
        const [ime, ...ost] = novo.split(" ");
        odluke.set(r.id, { ime, prezime: ost.join(" ") || null });
      }

      const red = {
        rezervacija: `${r.jedinica.naziv} ${r.datumOd.toISOString().slice(0, 10)} (${r.izvor}, ${r.status})`,
        "sadasnje ime": sadasnje,
        "ime iz izvora": izvori.map((x) => x.ime).join(" | "),
        izvor: izvori.map((x) => x.izvor).join(" | "),
        prijedlog: prijedlog === "UPISI" ? `UPISI: ${novo}` : prijedlog,
        "gost (id)": g.id,
        "rezervacija (id)": r.id,
      };
      redovi.push(red);
    }
  }

  console.log(`Gosti s >1 rezervacijom: ${new Set(redovi.map((r) => r["gost (id)"])).size}; rezervacija: ${redovi.length}`);
  console.log(`UPISI: ${redovi.filter((r) => r.prijedlog.startsWith("UPISI")).length}, NESIGURNO: ${redovi.filter((r) => r.prijedlog === "NESIGURNO").length}, ZADRZI: ${redovi.filter((r) => r.prijedlog === "ZADRZI").length}`);

  if (XLSX_PATH) {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(redovi);
    ws["!cols"] = [38, 26, 40, 60, 30, 38, 38].map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(wb, ws, "Oporavak imena");
    XLSX.writeFile(wb, XLSX_PATH);
    console.log("Excel:", XLSX_PATH);
  }

  if (APPLY) {
    const sve = await prisma.rezervacija.findMany({
      select: { id: true, gostIme: true, gostPrezime: true, gostTelefon: true,
        gost: { select: { ime: true, prezime: true, telefon: true } } },
    });
    const datum = new Date().toISOString().slice(0, 10);
    const backup = `pravila/backup-${datum}-oporavak-imena.json`;
    if (existsSync(backup)) throw new Error("Backup već postoji: " + backup);
    writeFileSync(backup, JSON.stringify(sve, null, 2));
    console.log("Backup:", backup);

    let n = 0;
    for (const r of sve) {
      if (r.gostIme) continue; // već ima snimak — ne diraj
      const o = odluke.get(r.id);
      const data = o
        ? { gostIme: o.ime, gostPrezime: o.prezime, gostTelefon: r.gost?.telefon ?? null }
        : { gostIme: r.gost?.ime ?? null, gostPrezime: r.gost?.prezime ?? null, gostTelefon: r.gost?.telefon ?? null };
      if (!data.gostIme) continue;
      await prisma.rezervacija.update({ where: { id: r.id }, data });
      n++;
    }
    console.log(`Backfill: ${n} rezervacija (od toga iz izvora: ${odluke.size}).`);
  } else {
    console.log("READ-ONLY: ništa nije upisano.");
  }
} finally {
  await prisma.$disconnect();
}
