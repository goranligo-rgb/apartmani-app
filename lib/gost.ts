import type { Prisma } from "@prisma/client";
import type { prisma } from "@/lib/prisma";

// Gost i snimak gosta na rezervaciji (zadatak B, 12/2026).
//
// Problem prije: upsert gosta po emailu prepisivao je ime postojećeg gosta,
// pa su sve ranije rezervacije s istim mailom (npr. netko rezervira za
// prijatelje) pokazivale ime zadnjeg gosta.
//
// Sada:
//  - Rezervacija ima vlastiti snimak: gostIme, gostPrezime, gostTelefon.
//    Prikaz čita snimak (ekstenzija u lib/prisma.ts), Gost je fallback.
//  - Gost se traži po email + ime + prezime (normalizirano). Isti email s
//    drugim imenom = NOVI Gost. Postojećem gostu se ime NIKAD ne prepisuje.

// prisma ili tx iz prisma.$transaction (prošireni klijent).
type Db = { gost: Pick<typeof prisma.gost, "findMany" | "update" | "create"> };

// trim, mala slova, bez dijakritike, jedan razmak.
export function normalizirajIme(s?: string | null): string {
  return String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function punoImeNorm(ime?: string | null, prezime?: string | null): string {
  return normalizirajIme([ime, prezime].filter(Boolean).join(" "));
}

export type GostPodaci = {
  ime: string;
  prezime?: string | null;
  email?: string | null;
  telefon?: string | null;
  adresa?: string | null;
  grad?: string | null;
  drzava?: string | null;
  jezik?: string | null;
};

type Opcije = {
  // Osvježi kontakt podatke (telefon, adresa, grad, drzava) PRONAĐENOG gosta
  // ako su zadani (ne-prazni). Ime/prezime se nikad ne mijenjaju.
  osvjeziKontakt?: boolean;
  // jezik: "uvijek" = prepiši ako je zadan (web forma), "akoPrazan" = samo ako
  // gost još nema jezik (Booking signal je slabiji).
  jezik?: "uvijek" | "akoPrazan";
};

// Pronađi gosta s istim emailom (bez obzira na velika/mala slova) I istim
// normaliziranim imenom+prezimenom; ako ne postoji — kreiraj novog.
// Bez emaila se uvijek kreira novi gost (kao i prije).
export async function pronadiIliKreirajGosta(
  db: Db,
  p: GostPodaci,
  opcije: Opcije = {},
) {
  const email = p.email?.trim() || null;
  const ciljIme = punoImeNorm(p.ime, p.prezime);

  if (email) {
    const kandidati = await db.gost.findMany({
      where: { email: { equals: email, mode: "insensitive" } },
      orderBy: { createdAt: "asc" },
    });
    const isti = kandidati.find((g) => punoImeNorm(g.ime, g.prezime) === ciljIme);

    if (isti) {
      const data: Prisma.GostUpdateInput = {};
      if (opcije.osvjeziKontakt) {
        if (p.telefon) data.telefon = p.telefon;
        if (p.adresa) data.adresa = p.adresa;
        if (p.grad) data.grad = p.grad;
        if (p.drzava) data.drzava = p.drzava;
      }
      if (p.jezik && (opcije.jezik === "uvijek" || (opcije.jezik === "akoPrazan" && !isti.jezik))) {
        data.jezik = p.jezik;
      }
      if (Object.keys(data).length === 0) return isti;
      return db.gost.update({ where: { id: isti.id }, data });
    }
  }

  return db.gost.create({
    data: {
      ime: p.ime,
      prezime: p.prezime || null,
      email,
      telefon: p.telefon || null,
      adresa: p.adresa || null,
      grad: p.grad || null,
      drzava: p.drzava || null,
      ...(p.jezik ? { jezik: p.jezik } : {}),
    },
  });
}

// Polja snimka za Rezervacija create/update.
export function snimakGosta(p: { ime?: string | null; prezime?: string | null; telefon?: string | null }) {
  return {
    gostIme: p.ime?.trim() || null,
    gostPrezime: p.prezime?.trim() || null,
    gostTelefon: p.telefon?.trim() || null,
  };
}

// Prikaz: lib/prisma.ts (ekstenzija "snimak-gosta") automatski prepisuje
// rezervacija.gost.ime/prezime/telefon vrijednostima snimka.
