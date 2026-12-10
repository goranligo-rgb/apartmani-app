// Jednokratno (odluka vlasnika 12/2026): otkaži 5 otvorenih zahtjeva za
// akontaciju na testnim rezervacijama (Marty 4 27.8.2026 ×4, Eva 1 19.6.2026 ×1).
// Rezervacije, njihovi statusi i računi se NE diraju. Bez maila/SMS-a.
// Backup pogođenih redova prije upisa.
//   node --env-file=.env scripts/jednokratno/otkazi-testne-akontacije-2026.mjs [--apply]
import { PrismaClient } from "@prisma/client";
import { writeFileSync, existsSync } from "node:fs";

const PLACANJA = [
  "dcdf9c7b-4036-43e2-a8f8-849766d6335f", // Eva 1 19.6.
  "167de6de-5555-4164-9d17-d3904b6f1ae0", // Marty 4 27.8.
  "e275fff9-3803-4eb9-bfad-16afe5cbc263",
  "55299160-1481-455c-9467-434340b11a28",
  "d2ccafa2-d5a5-4aea-a415-6f0e46a64861",
];
const NAPOMENA = "Otkazano 12/2026 (testna rezervacija, otvoreni zahtjev)";
const APPLY = process.argv.includes("--apply");
const prisma = new PrismaClient();

try {
  const p = await prisma.placanje.findMany({ where: { id: { in: PLACANJA } } });
  if (p.length !== PLACANJA.length) throw new Error(`Nađeno ${p.length}/${PLACANJA.length} plaćanja`);
  for (const x of p) {
    if (x.tip !== "AKONTACIJA" || !["CEKA_PLACANJE", "ZAHTJEV_POSLAN"].includes(x.status))
      throw new Error("Neočekivano plaćanje: " + JSON.stringify(x));
    console.log(x.id, x.tip, x.iznos, x.status, "→ OTKAZANO");
  }
  if (!APPLY) { console.log("DRY-RUN."); process.exit(0); }

  const backup = `pravila/backup-${new Date().toISOString().slice(0, 10)}-testne-akontacije.json`;
  if (existsSync(backup)) throw new Error("Backup već postoji: " + backup);
  writeFileSync(backup, JSON.stringify(p, null, 2));
  console.log("Backup:", backup);

  await prisma.$transaction([
    ...p.map((x) =>
      prisma.placanje.update({
        where: { id: x.id },
        data: { status: "OTKAZANO", napomena: x.napomena ? `${x.napomena}\n${NAPOMENA}` : NAPOMENA },
      }),
    ),
    ...[...new Set(p.map((x) => x.rezervacijaId))].map((rezervacijaId) =>
      prisma.rezervacijaPromjena.create({
        data: {
          rezervacijaId,
          tip: "OTKAZAN_ZAHTJEV_PLACANJA",
          opis: `${NAPOMENA}: ${p.filter((x) => x.rezervacijaId === rezervacijaId).length} zahtjev(a) za akontaciju.`,
          stariPodaci: JSON.stringify(p.filter((x) => x.rezervacijaId === rezervacijaId).map((x) => ({ id: x.id, status: x.status }))),
          noviPodaci: JSON.stringify({ status: "OTKAZANO" }),
          korisnikIme: "Skripta (odluka vlasnika)",
        },
      }),
    ),
  ]);
  console.log("UPISANO.");
} finally {
  await prisma.$disconnect();
}
