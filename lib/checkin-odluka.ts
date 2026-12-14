// ── Čiste odluke za check-in tok (SMS + TTLock šifra) ──
//
// Bez importa (mreža, prisma, env) — trivijalno unit-testabilno, isto kao
// lib/ttlock-odluka.ts. Pokretanje testa: npx tsx lib/checkin-odluka.test.ts

export type SifraZapis = {
  sifra: string;
  status: string;
};

export type SifraOdluka =
  | { ok: true; sifra: string }
  | { ok: false; razlog: "NEMA_SIFRE" | "RAZLICITE_SIFRE" };

/**
 * Koja šifra ide gostu u poruku? UVIJEK ona iz baze (ista koja je poslana na
 * brave), nikad lokalno izračunata. Ako rezervacija ima više brava (glavni
 * ulaz + apartman), sve moraju imati ISTU šifru — inače gost dobiva broj koji
 * ne otvara sva vrata, pa poruku ne šaljemo.
 */
export function jedinstvenaSifra(sifre: SifraZapis[]): SifraOdluka {
  if (sifre.length === 0) return { ok: false, razlog: "NEMA_SIFRE" };
  const razlicite = new Set(sifre.map((s) => s.sifra.trim()));
  if (razlicite.size !== 1) return { ok: false, razlog: "RAZLICITE_SIFRE" };
  return { ok: true, sifra: sifre[0].sifra.trim() };
}
