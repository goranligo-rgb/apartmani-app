import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  getRezervacijeIBlokade,
  type RezervacijaCard,
} from "@/lib/rezervacije-union";
import RezervacijeLista from "./RezervacijeLista";
import {
  datumKljuc,
  type IzvorGrupa,
  type ListaRed,
  type ObjektOpcija,
  type PrikazStatus,
} from "./lista-tipovi";

export const dynamic = "force-dynamic";

const OTPIS_RE = /otpis/i;

function izvorGrupa(card: RezervacijaCard): IzvorGrupa {
  if (card.source === "BLOKADA") return "BOOKING";
  if (card.izvor === "WEB") return "WEB";
  if (card.izvor === "BOOKING" || card.izvor === "AIRBNB") return "BOOKING";
  return "ADMIN";
}

// Otpisani dio ostatka: otkazana uplata s napomenom o otpisu (tako se otpis
// danas bilježi), a ako nje nema, napomena rezervacije o otpisu na završenom
// boravku otpisuje cijeli preostali iznos. Samo za prikaz — ništa se ne sprema.
function otpisaniIznos(card: RezervacijaCard, sirovOstatak: number): number {
  if (card.source !== "REZERVACIJA" || sirovOstatak <= 0) return 0;
  const r = card.rezervacija;

  const izUplata = r.placanja
    .filter((p) => p.status === "OTKAZANO" && OTPIS_RE.test(p.napomena || ""))
    .reduce((s, p) => s + Number(p.iznos || 0), 0);

  if (izUplata > 0) return Math.min(izUplata, sirovOstatak);
  if (r.status === "ZAVRSENO" && OTPIS_RE.test(r.napomena || "")) {
    return sirovOstatak;
  }
  return 0;
}

function prikazStatus(
  card: RezervacijaCard,
  ostatak: number,
  otpisano: number,
  placeno: number,
  danas: string,
  doKljuc: string,
): PrikazStatus {
  if (card.status === "OTKAZANO") return "OTKAZANO";
  if (card.source === "BLOKADA") return "BOOKING_BLOKADA";
  if (otpisano > 0 && ostatak <= 0) return "OTPISANO";
  if (ostatak <= 0) return doKljuc < danas ? "ZAVRSENO" : "PLACENO";
  if (placeno > 0) return "CEKA_OSTATAK";
  if (card.status === "UPIT" || card.status === "CEKA_POTVRDU") {
    return "CEKA_POTVRDU";
  }
  return "CEKA_AKONTACIJU";
}

function uRed(card: RezervacijaCard, danas: string): ListaRed {
  const rez = card.source === "REZERVACIJA" ? card.rezervacija : null;

  // Snimak gosta na rezervaciji ima prednost (vidi schema.prisma), Gost je fallback.
  const ime = (rez?.gostIme ?? card.ime ?? "").trim();
  const prezime = (rez?.gostPrezime ?? card.prezime ?? "").trim();
  const telefon = rez?.gostTelefon ?? card.telefon ?? null;
  const gost = `${ime} ${prezime}`.trim();

  const ukupno = Number(card.iznosUkupno ?? 0);
  const placeno = card.iznosPlaceno;
  const otkazano = card.status === "OTKAZANO";
  const sirovOstatak = Math.max(ukupno - placeno, 0);
  const otpisano = otkazano ? 0 : otpisaniIznos(card, sirovOstatak);
  const ostatak =
    otkazano || card.source === "BLOKADA"
      ? 0
      : Math.max(sirovOstatak - otpisano, 0);
  const preplaceno = placeno - ukupno > 0.01 ? placeno - ukupno : 0;

  const od = datumKljuc(card.datumOd);
  const doK = datumKljuc(card.datumDo);
  const racuni = rez ? rez.racuni.map((r) => r.brojRacuna).filter(Boolean) : [];
  const bookingId = rez?.bookingExternalId ?? "";

  const trazi = [
    gost,
    card.email,
    telefon,
    (telefon || "").replace(/\D/g, ""),
    card.id,
    bookingId,
    ...racuni,
  ]
    .filter(Boolean)
    .join(" | ")
    .toLocaleLowerCase("hr-HR");

  return {
    id: card.id,
    href: card.detailHref,
    blokada: card.source === "BLOKADA",
    gost,
    telefon,
    email: card.email,
    objektId: card.jedinica.objekt.id,
    objekt: card.jedinica.objekt.naziv,
    jedinicaId: card.jedinica.id,
    jedinica: card.jedinica.naziv,
    od,
    do: doK,
    noci: card.brojNocenja,
    osobe: card.brojOsoba,
    izvor: izvorGrupa(card),
    izvorRaw: card.izvor,
    status: prikazStatus(card, ostatak, otpisano, placeno, danas, doK),
    ukupno,
    placeno,
    ostatak,
    otpisano,
    preplaceno,
    racuni,
    trazi,
  };
}

export default async function AdminRezervacijePage() {
  const danas = datumKljuc(new Date());

  const [objektiDb, kartice] = await Promise.all([
    prisma.objekt.findMany({
      orderBy: { naziv: "asc" },
      select: {
        id: true,
        naziv: true,
        jedinice: { select: { id: true, naziv: true }, orderBy: { naziv: "asc" } },
      },
    }),
    getRezervacijeIBlokade({ ukljuciOtkazane: true }),
  ]);

  const objekti: ObjektOpcija[] = objektiDb;
  const redovi = kartice.map((c) => uRed(c, danas));

  return (
    <main
      className="min-h-screen px-3 py-5 md:px-6"
      style={{
        fontFamily: "Calibri, Segoe UI, Arial, sans-serif",
        background:
          "linear-gradient(180deg, #f6f1e8 0%, #efe6d8 48%, #eadfce 100%)",
      }}
    >
      <div className="mx-auto max-w-7xl text-[#2e2923]">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link
              href="/admin"
              className="text-sm font-black text-[#9b6b12] hover:text-[#2e2923]"
            >
              ← Admin
            </Link>
            <h1 className="mt-1 text-3xl font-black">Rezervacije</h1>
          </div>

          <Link
            href="/admin/rezervacije/nova"
            className="border border-[#caa870] bg-[#c79a57] px-4 py-2 text-sm font-black text-white transition hover:brightness-95"
          >
            + Nova ručna rezervacija
          </Link>
        </div>

        <RezervacijeLista redovi={redovi} objekti={objekti} danas={danas} />
      </div>
    </main>
  );
}
