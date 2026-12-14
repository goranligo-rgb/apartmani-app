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

/**
 * Prozor check-in SMS-a: dolasci od DANAS do DANAS + danaPrije, uključivo.
 * Prvi pokušaj je i dalje danaPrije dana prije dolaska; ako ne uspije (greška
 * brave/Infobipa) ili rezervacija nastane kasnije, cron pokuša svaki sljedeći
 * dan do dana dolaska. Prošli dolasci (datumOd < danas) NIKAD nisu u prozoru.
 *
 * `danasUtcPonoc` = UTC ponoć hrvatskog "danas" (startOfTodayInZagreb), pa je
 * granica dana neovisna o zoni servera. datumOd je u bazi UTC podne (ili ponoć
 * za Excel import) istog datuma — oboje upada u [od, doIskljucivo).
 */
export function prozorCheckinSms(
  danasUtcPonoc: Date,
  danaPrije: number
): { od: Date; doIskljucivo: Date } {
  const dana = Number.isFinite(danaPrije) && danaPrije >= 0 ? Math.floor(danaPrije) : 3;
  const DAN_MS = 24 * 60 * 60 * 1000;
  return {
    od: new Date(danasUtcPonoc.getTime()),
    doIskljucivo: new Date(danasUtcPonoc.getTime() + (dana + 1) * DAN_MS),
  };
}

// Za dry-run ispis: sakrij šifru u tekstu SMS-a (*1234# → *****#).
export function maskirajSifruUTekstu(tekst: string): string {
  return tekst.replace(/\*(\d{3,8})#/g, (_, b: string) => `*${"•".repeat(b.length)}#`);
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
