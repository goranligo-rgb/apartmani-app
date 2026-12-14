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

export type AktivnaSifraOdluka =
  | { ok: true; sifra: string }
  | { ok: false; razlog: "NEMA_SIFRE" | "NIJE_NA_BRAVI" | "RAZLICITE_SIFRE" };

/**
 * Šifra koju smijemo poslati ili prikazati gostu: SVI zapisi rezervacije
 * moraju biti POSLANO (aktivni na bravi) i imati istu šifru. CEKA/GRESKA
 * znači da gost ne bi ušao — poruka se ne šalje, šifra se ne prikazuje.
 */
export function aktivnaSifra(sifre: SifraZapis[]): AktivnaSifraOdluka {
  if (sifre.length === 0) return { ok: false, razlog: "NEMA_SIFRE" };
  if (sifre.some((s) => s.status !== "POSLANO")) {
    return { ok: false, razlog: "NIJE_NA_BRAVI" };
  }
  return jedinstvenaSifra(sifre);
}

// Tekst za admina kad slanje šifre gostu nije dopušteno.
export function opisRazlogaSifre(
  razlog: "NEMA_SIFRE" | "NIJE_NA_BRAVI" | "RAZLICITE_SIFRE"
): string {
  switch (razlog) {
    case "NEMA_SIFRE":
      return "Rezervacija nema TTLock šifru. Prvo spremi šifru i pošalji je na brave.";
    case "NIJE_NA_BRAVI":
      return "TTLock šifra nije aktivna na svim bravama (status CEKA ili GRESKA). Prvo klikni \"Pošalji šifru na TTLock brave\".";
    case "RAZLICITE_SIFRE":
      return "Brave ove rezervacije imaju različite šifre. Uskladi šifru u TTLock pristupu i pošalji je na brave.";
  }
}
