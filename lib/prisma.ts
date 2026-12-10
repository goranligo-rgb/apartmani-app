import { PrismaClient } from "@prisma/client";

// ── Snimak gosta na rezervaciji (zadatak B, 12/2026) ─────────────────────────
// Rezervacija ima vlastite gostIme/gostPrezime/gostTelefon. Da sav postojeći
// prikaz (admin, računi, mailovi, kalendar, čišćenje, cronovi) koji čita
// `rezervacija.gost.ime` automatski pokaže ime S REZERVACIJE (a ne zadnje ime
// zapisano na Gostu), ekstenzija:
//   1) u svaki `select` koji traži relaciju `gost` doda gostIme/gostPrezime/
//      gostTelefon (samo Rezervacija ima relaciju `gost`; `include` ionako
//      vraća sve skalare),
//   2) u rezultatu, na svakom objektu koji ima `gost` i popunjen `gostIme`,
//      prepiše gost.ime/prezime (i telefon ako je u snimku) vrijednostima snimka.
// Stare rezervacije bez snimka (gostIme null) i dalje pokazuju Gost.

const SNIMAK = ["gostIme", "gostPrezime", "gostTelefon"] as const;

export function dodajSnimakUSelect(o: unknown): void {
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) {
    o.forEach(dodajSnimakUSelect);
    return;
  }
  for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
    if (k === "where" || k === "data" || k === "orderBy" || k === "cursor") continue;
    if (k === "select" && v && typeof v === "object" && (v as Record<string, unknown>).gost) {
      const sel = v as Record<string, unknown>;
      for (const f of SNIMAK) if (sel[f] === undefined) sel[f] = true;
    }
    dodajSnimakUSelect(v);
  }
}

function jeObican(o: unknown): o is Record<string, unknown> {
  if (!o || typeof o !== "object") return false;
  const p = Object.getPrototypeOf(o);
  return p === Object.prototype || p === null;
}

export function primijeniSnimak(o: unknown, dubina = 0): void {
  if (dubina > 12 || !o || typeof o !== "object") return;
  if (Array.isArray(o)) {
    for (const x of o) primijeniSnimak(x, dubina + 1);
    return;
  }
  if (!jeObican(o)) return;
  const g = o.gost;
  if (jeObican(g) && typeof o.gostIme === "string" && o.gostIme.trim()) {
    const novi: Record<string, unknown> = { ...g };
    if ("ime" in g) novi.ime = o.gostIme;
    if ("prezime" in g) novi.prezime = (o.gostPrezime as string | null) ?? null;
    if ("telefon" in g && typeof o.gostTelefon === "string" && o.gostTelefon.trim()) {
      novi.telefon = o.gostTelefon;
    }
    o.gost = novi;
  }
  for (const v of Object.values(o)) {
    if (v && typeof v === "object") primijeniSnimak(v, dubina + 1);
  }
}

function napraviKlijenta() {
  return new PrismaClient().$extends({
    name: "snimak-gosta",
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          dodajSnimakUSelect(args);
          const rezultat = await query(args);
          primijeniSnimak(rezultat);
          return rezultat;
        },
      },
    },
  });
}

type Klijent = ReturnType<typeof napraviKlijenta>;

const globalForPrisma = global as unknown as {
  prismaSnimak: Klijent;
};

export const prisma = globalForPrisma.prismaSnimak || napraviKlijenta();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaSnimak = prisma;
}
