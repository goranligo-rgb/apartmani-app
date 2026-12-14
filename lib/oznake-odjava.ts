// ── Čiste funkcije za oznaku odjave od zahvala (BEZ_ZAHVALE) ──
//
// Bez importa (prisma, env) — unit-testabilno. lib/odjava-zahvala.ts ih
// re-exporta; tamo je i potpis linka i upis odjave u bazu.

export const OZNAKA_BEZ_ZAHVALE = "BEZ_ZAHVALE";

export function parseOznake(oznake?: string | null): string[] {
  return String(oznake || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

export function imaOdjavuZahvale(oznake?: string | null): boolean {
  return parseOznake(oznake).includes(OZNAKA_BEZ_ZAHVALE);
}

/**
 * Oznake s admin forme ne sadrže BEZ_ZAHVALE (nije checkbox), pa bi spremanje
 * gosta tiho poništilo odjavu (GDPR). Ova funkcija vraća oznake s forme uz
 * zadržanu odjavu ako ju je gost već imao.
 */
export function zadrziOdjavuZahvale(
  oznakeSForme: string,
  postojeceOznake?: string | null
): string {
  const nove = parseOznake(oznakeSForme);
  if (imaOdjavuZahvale(postojeceOznake) && !nove.includes(OZNAKA_BEZ_ZAHVALE)) {
    nove.push(OZNAKA_BEZ_ZAHVALE);
  }
  return nove.join(",");
}
