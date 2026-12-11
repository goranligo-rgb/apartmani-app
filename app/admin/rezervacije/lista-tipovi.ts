// Zajednički tipovi i pomoćne funkcije za listu /admin/rezervacije.
// Samo prikaz: ništa ovdje ne mijenja rezervacije, plaćanja ni mailove.

export type IzvorGrupa = "WEB" | "BOOKING" | "ADMIN";

// Jedan prikazni status po retku (umjesto DB statusa + bedža "Završna uplata").
export type PrikazStatus =
  | "CEKA_POTVRDU"
  | "CEKA_AKONTACIJU"
  | "CEKA_OSTATAK"
  | "PLACENO"
  | "ZAVRSENO"
  | "OTPISANO"
  | "BOOKING_BLOKADA"
  | "OTKAZANO";

export const STATUS_LABEL: Record<PrikazStatus, string> = {
  CEKA_POTVRDU: "Čeka potvrdu",
  CEKA_AKONTACIJU: "Čeka akontaciju",
  CEKA_OSTATAK: "Čeka ostatak",
  PLACENO: "Plaćeno",
  ZAVRSENO: "Završeno",
  OTPISANO: "Otpisano",
  BOOKING_BLOKADA: "Booking blokada",
  OTKAZANO: "Otkazano",
};

export const STATUS_RED: PrikazStatus[] = [
  "CEKA_POTVRDU",
  "CEKA_AKONTACIJU",
  "CEKA_OSTATAK",
  "PLACENO",
  "ZAVRSENO",
  "OTPISANO",
  "BOOKING_BLOKADA",
  "OTKAZANO",
];

export const IZVOR_LABEL: Record<IzvorGrupa, string> = {
  WEB: "Web",
  BOOKING: "Booking",
  ADMIN: "Admin / ručno",
};

export type ListaRed = {
  id: string;
  href: string | null;
  blokada: boolean;
  gost: string; // "Ime Prezime" ili "" kad nema imena
  telefon: string | null;
  email: string | null;
  objektId: string;
  objekt: string;
  jedinicaId: string;
  jedinica: string;
  od: string; // YYYY-MM-DD (Europe/Zagreb)
  do: string; // YYYY-MM-DD (Europe/Zagreb)
  noci: number;
  osobe: number | null;
  izvor: IzvorGrupa;
  izvorRaw: string;
  status: PrikazStatus;
  ukupno: number;
  placeno: number;
  ostatak: number; // efektivni ostatak (nakon otpisa), 0 za otkazane
  otpisano: number; // iznos otpisan (0 ako nema otpisa)
  preplaceno: number; // placeno - ukupno kad je > 0
  racuni: string[];
  trazi: string; // lowercase "haystack" za pretragu
};

export type ObjektOpcija = {
  id: string;
  naziv: string;
  jedinice: { id: string; naziv: string }[];
};

// YYYY-MM-DD u hrvatskoj vremenskoj zoni.
export function datumKljuc(d: Date): string {
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Zagreb" });
}
