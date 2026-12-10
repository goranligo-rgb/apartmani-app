// Migracija: Supabase bucket "racuni" -> PRIVATAN.
//
// NE POKREĆE SE AUTOMATSKI. Pokreni ručno tek nakon deploya koda koji čita
// PDF-ove kroz lib/racun-pdf.ts (potpisani URL / service key).
//
//   node --env-file=.env.local scripts/racuni-bucket-privatan.mjs           # dry-run (samo provjera)
//   node --env-file=.env.local scripts/racuni-bucket-privatan.mjs --apply   # postavi bucket privatnim
//
// Dry-run:
//   - za svaki Racun s pdfUrl provjeri da se iz pdfUrl može izvući putanja
//     u bucketu "racuni" i da datoteka stvarno postoji;
//   - ispiše račune čiji pdfUrl nije u bucketu (npr. stari lokalni "/racuni/x.pdf")
//     — njih treba ručno re-generirati, kod ih ne može otvoriti.
// --apply: dodatno postavlja bucket "racuni" na public=false.
// Baza se NE mijenja (Racun.pdfUrl ostaje isti; koristi se kao identifikator).

import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "racuni";
const apply = process.argv.includes("--apply");

function racunPdfPath(pdfUrl) {
  if (!pdfUrl) return null;
  const m = pdfUrl.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/racuni\/([^?#]+)/);
  if (m) return decodeURIComponent(m[1]);
  if (!pdfUrl.startsWith("http") && !pdfUrl.startsWith("/")) return pdfUrl.replace(/^racuni\//, "");
  return null;
}

const prisma = new PrismaClient();
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

try {
  const racuni = await prisma.racun.findMany({
    where: { pdfUrl: { not: null } },
    select: { id: true, brojRacuna: true, pdfUrl: true },
    orderBy: { createdAt: "asc" },
  });

  // Sve datoteke u bucketu (root; generateRacunPdf sprema bez podmapa).
  const postoje = new Set();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(BUCKET).list("", { limit: 1000, offset });
    if (error) throw error;
    data.forEach((f) => postoje.add(f.name));
    if (data.length < 1000) break;
  }

  let ok = 0;
  const problemi = [];
  for (const r of racuni) {
    const path = racunPdfPath(r.pdfUrl);
    if (!path) problemi.push([r.brojRacuna, r.id, "pdfUrl nije u bucketu", r.pdfUrl]);
    else if (!path.includes("/") && !postoje.has(path)) problemi.push([r.brojRacuna, r.id, "datoteka ne postoji", path]);
    else ok++;
  }

  console.log(`Računa s PDF-om: ${racuni.length}, ispravnih: ${ok}, problema: ${problemi.length}`);
  for (const p of problemi) console.log("  -", p.join(" | "));

  if (!apply) {
    console.log("\nDry-run. Za postavljanje bucketa privatnim pokreni s --apply.");
  } else {
    const { error } = await supabase.storage.updateBucket(BUCKET, { public: false });
    if (error) throw error;
    console.log(`\nBucket "${BUCKET}" je sada PRIVATAN.`);
  }
} finally {
  await prisma.$disconnect();
}
