// Jednokratno (odluka vlasnika 12/2026): snimak imena na dvije testne
// rezervacije ispravi prema imenu na poklon-bonu (ime u trenutku izdavanja bona).
// Bon ima samo ime → prezime null. Telefon se ne dira. Backup prije upisa.
//   node --env-file=.env scripts/jednokratno/ispravi-imena-po-bonovima.mjs [--apply]
import { PrismaClient } from "@prisma/client";
import { writeFileSync, existsSync } from "node:fs";

const ISPRAVCI = [
  { kod: "MS-TBHUCQ", rezervacijaId: "92cb6a02-e65e-4c07-95d7-0a9dbe7c6e6e" }, // Marty 5 3.-6.6.2026
  { kod: "MS-PD84TB", rezervacijaId: "059cf283-9486-4473-aadd-2aa692fd3f81" }, // Marty 4 29.6.-5.7.2026
];
const APPLY = process.argv.includes("--apply");
const prisma = new PrismaClient();

try {
  const plan = [];
  for (const i of ISPRAVCI) {
    const bon = await prisma.poklonBon.findUniqueOrThrow({ where: { kod: i.kod } });
    if (bon.rezervacijaId !== i.rezervacijaId) throw new Error("Bon nije na očekivanoj rezervaciji: " + i.kod);
    const r = await prisma.rezervacija.findUniqueOrThrow({
      where: { id: i.rezervacijaId },
      select: { id: true, gostIme: true, gostPrezime: true, gostTelefon: true },
    });
    plan.push({ r, ime: bon.imeVlasnika, kod: i.kod });
    console.log(`${i.rezervacijaId.slice(0, 8)}: "${r.gostIme} ${r.gostPrezime ?? ""}" → "${bon.imeVlasnika}" (bon ${i.kod})`);
  }
  if (!APPLY) { console.log("DRY-RUN."); process.exit(0); }

  const backup = `pravila/backup-${new Date().toISOString().slice(0, 10)}-imena-po-bonovima.json`;
  if (existsSync(backup)) throw new Error("Backup već postoji: " + backup);
  writeFileSync(backup, JSON.stringify(plan.map((p) => p.r), null, 2));
  console.log("Backup:", backup);

  await prisma.$transaction(plan.flatMap((p) => [
    prisma.rezervacija.update({ where: { id: p.r.id }, data: { gostIme: p.ime, gostPrezime: null } }),
    prisma.rezervacijaPromjena.create({
      data: {
        rezervacijaId: p.r.id,
        tip: "GOST_NAPOMENA",
        opis: `Ime na rezervaciji ispravljeno prema poklon-bonu ${p.kod} (oporavak imena 12/2026).`,
        stariPodaci: JSON.stringify({ gostIme: p.r.gostIme, gostPrezime: p.r.gostPrezime }),
        noviPodaci: JSON.stringify({ gostIme: p.ime, gostPrezime: null }),
        korisnikIme: "Skripta (odluka vlasnika)",
      },
    }),
  ]));
  console.log("UPISANO.");
} finally {
  await prisma.$disconnect();
}
