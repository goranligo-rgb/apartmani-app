// Otpisani dio ostatka rezervacije — SAMO ZA PRIKAZ (lista + detalj), ništa
// se ne sprema i ne mijenja logiku naplate/mailova.
//
// Otpis se danas bilježi kao otkazana uplata s napomenom o otpisu (npr.
// OSTATAK, status OTKAZANO, "Ostatak 210 EUR otpisan 12/2026"). Ako takve
// uplate nema, napomena rezervacije o otpisu na ZAVRSENO rezervaciji otpisuje
// cijeli preostali iznos.

const OTPIS_RE = /otpis/i;

type ZaOtpis = {
  status: string;
  napomena: string | null;
  placanja: { status: string; napomena: string | null; iznos: number | null }[];
};

export function otpisaniIznos(rez: ZaOtpis, sirovOstatak: number): number {
  if (rez.status === "OTKAZANO" || sirovOstatak <= 0) return 0;

  const izUplata = rez.placanja
    .filter((p) => p.status === "OTKAZANO" && OTPIS_RE.test(p.napomena || ""))
    .reduce((s, p) => s + Number(p.iznos || 0), 0);

  if (izUplata > 0) return Math.min(izUplata, sirovOstatak);
  if (rez.status === "ZAVRSENO" && OTPIS_RE.test(rez.napomena || "")) {
    return sirovOstatak;
  }
  return 0;
}
