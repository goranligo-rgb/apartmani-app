// Jednokratno (odluka vlasnika 12/2026): Marty 1, 2.–4.10.2026 (WEB) —
// ostatak 210 EUR otpisan. Otvoreni zahtjev OSTATAK → OTKAZANO, rezervacija
// → ZAVRSENO, napomena. BEZ maila/SMS-a. Backup pogođenih redova prije upisa.
//   node --env-file=.env scripts/jednokratno/zatvori-marty1-2026-10.mjs [--apply]
import { PrismaClient } from "@prisma/client";
import { writeFileSync, existsSync } from "node:fs";

const REZ_ID = "d6de5e61-b564-451f-90cf-96eb76203c6f";
const PLACANJE_ID = "34a044eb-c2b3-46a2-b47d-5b97c7160282";
const NAPOMENA = "Ostatak 210 EUR otpisan 12/2026";
const APPLY = process.argv.includes("--apply");
const prisma = new PrismaClient();

try {
  const rez = await prisma.rezervacija.findUniqueOrThrow({ where: { id: REZ_ID } });
  const plac = await prisma.placanje.findUniqueOrThrow({ where: { id: PLACANJE_ID } });

  if (plac.rezervacijaId !== REZ_ID || plac.tip !== "OSTATAK" || plac.status !== "CEKA_PLACANJE" || plac.iznos !== 210)
    throw new Error("Plaćanje nije očekivano otvoreno OSTATAK 210: " + JSON.stringify(plac));
  if (rez.status !== "POTVRDENO") throw new Error("Rezervacija nije POTVRDENO: " + rez.status);

  const novaNapomena = rez.napomena ? `${rez.napomena}\n${NAPOMENA}` : NAPOMENA;
  console.log("Rezervacija:", rez.status, "→ ZAVRSENO; napomena:", JSON.stringify(novaNapomena));
  console.log("Plaćanje OSTATAK 210:", plac.status, "→ OTKAZANO");
  if (!APPLY) { console.log("DRY-RUN."); process.exit(0); }

  const datum = new Date().toISOString().slice(0, 10);
  const backup = `pravila/backup-${datum}-marty1-otpis.json`;
  if (existsSync(backup)) throw new Error("Backup već postoji: " + backup);
  writeFileSync(backup, JSON.stringify({ rezervacija: rez, placanje: plac }, null, 2));
  console.log("Backup:", backup);

  await prisma.$transaction([
    prisma.placanje.update({
      where: { id: PLACANJE_ID },
      data: { status: "OTKAZANO", napomena: NAPOMENA },
    }),
    prisma.rezervacija.update({
      where: { id: REZ_ID },
      data: { status: "ZAVRSENO", napomena: novaNapomena },
    }),
    prisma.rezervacijaPromjena.create({
      data: {
        rezervacijaId: REZ_ID,
        tip: "OTPIS_OSTATKA",
        opis: NAPOMENA + " (zahtjev za ostatak otkazan, rezervacija zatvorena).",
        stariPodaci: JSON.stringify({ status: rez.status, placanjeStatus: plac.status }),
        noviPodaci: JSON.stringify({ status: "ZAVRSENO", placanjeStatus: "OTKAZANO" }),
        korisnikIme: "Skripta (odluka vlasnika)",
      },
    }),
  ]);
  console.log("UPISANO.");
} finally {
  await prisma.$disconnect();
}
