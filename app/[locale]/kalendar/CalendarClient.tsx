"use client";

import Image from "next/image";
import { optimizabilnaSlika } from "@/lib/slike-url";
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { kalendarTekst } from "@/config/kalendar-tekst";
import { fontSerif } from "@/lib/font-serif";

type CjenikItem = {
  datumOd: string;
  datumDo: string;
  cijenaNocenja: number;
  minimalniBoravak: number;
};

// Imena gosta i razlog/izvor blokade server šalje SAMO uz admin sesiju.
type RezervacijaItem = {
  status: string;
  datumOd: string;
  datumDo: string;
  gostIme?: string;
  gostPrezime?: string;
};

type BlokadaItem = {
  id?: string;
  datumOd: string;
  datumDo: string;
  razlog?: string | null;
  izvor?: string;
};

function imeGosta(r: RezervacijaItem) {
  return `${r.gostIme ?? ""} ${r.gostPrezime ?? ""}`.trim();
}

function opisBlokade(b: BlokadaItem) {
  return b.razlog || b.izvor || "—";
}

type DashboardSlikaItem = {
  id: string;
  url: string;
  objektNaziv: string;
  sortOrder: number;
};

type JedinicaItem = {
  id: string;
  naziv: string;
  objektNaziv: string;
  osnovniKapacitet: number;
  dodatniKapacitet: number;
  brojSpavacihSoba?: number | null;
  brojKupaona?: number | null;
  slika?: string | null;
  cjenici: CjenikItem[];
  rezervacije: RezervacijaItem[];
  blokade: BlokadaItem[];
};

const UI_COLORS = {
  slobodno: "#6fcd46",
  slobodnoBorder: "#57a838",

  zauzeto: "#c02c20",
  zauzetoBorder: "#9a2219",

  odabrano: "#2986cc",
  odabranoBorder: "#1f6aa3",

  blokirano: "#e5e7eb",
  blokiranoBorder: "#d1d5db",

  gold: "#c79a57",
  goldSoft: "rgba(199, 154, 87, 0.18)",

  dark: "#0b252b",
  brown: "#2e2923",
  muted: "#6f665a",
  bg: "#f6f1e8",
};

// Javni prikaz: prigušene boje (zauzeto nije jarko crveno), zlatni odabir.
const JAVNO = {
  slobodno: "#fffdf8",
  slobodnoBorder: "#e9dfcf",
  zauzeto: "#efe7e4",
  zauzetoBorder: "#e4d8d3",
  srafura:
    "repeating-linear-gradient(135deg, rgba(140, 110, 102, 0.17) 0 1.5px, transparent 1.5px 7px)",
  izvan: "#f2efea",
  izvanBorder: "#ebe6df",
  odabrano: "#c79a57",
  raspon: "#f4e6cc",
  rasponBorder: "#e6cc9c",
};

function dodajMjesec(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, "0")}`;
}

function nazivDana(locale: string) {
  // 2024-01-01 je ponedjeljak.
  return Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: "short" }),
  );
}

function parseIsoDate(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toIso(date: Date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isPastDate(dayIso: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const d = parseIsoDate(dayIso);
  d.setHours(0, 0, 0, 0);

  return d < today;
}

function isToday(dayIso: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const d = parseIsoDate(dayIso);
  d.setHours(0, 0, 0, 0);

  return d.getTime() === today.getTime();
}

function monthDays(monthIso: string, offset: number, locale = "hr-HR") {
  const [y, m] = monthIso.split("-").map(Number);
  const first = new Date(y, m - 1 + offset, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  const last = new Date(year, month + 1, 0).getDate();

  const blanks = (first.getDay() + 6) % 7;
  const days: (string | null)[] = Array.from({ length: blanks }, () => null);

  for (let i = 1; i <= last; i++) {
    days.push(toIso(new Date(year, month, i)));
  }

  return {
    label: first.toLocaleDateString(locale, {
      month: "long",
      year: "numeric",
    }),
    days,
  };
}

function findCjenik(dayIso: string, cjenici: CjenikItem[]) {
  const day = parseIsoDate(dayIso);

  return cjenici.find((c) => {
    const od = parseIsoDate(c.datumOd);
    const doDatuma = parseIsoDate(c.datumDo);
    return day >= od && day <= doDatuma;
  });
}

function isDayOccupied(dayIso: string, rezervacije: RezervacijaItem[]) {
  const current = parseIsoDate(dayIso);

  return rezervacije.find((r) => {
    if (r.status === "OTKAZANO") return false;

    const start = parseIsoDate(r.datumOd);
    const end = parseIsoDate(r.datumDo);

    return current >= start && current < end;
  });
}

function isCheckoutDay(dayIso: string, rezervacije: RezervacijaItem[]) {
  const current = parseIsoDate(dayIso);

  return rezervacije.find((r) => {
    if (r.status === "OTKAZANO") return false;

    const end = parseIsoDate(r.datumDo);

    return current.getTime() === end.getTime();
  });
}

function isCheckinDay(dayIso: string, rezervacije: RezervacijaItem[]) {
  const current = parseIsoDate(dayIso);

  return rezervacije.find((r) => {
    if (r.status === "OTKAZANO") return false;

    const start = parseIsoDate(r.datumOd);

    return current.getTime() === start.getTime();
  });
}

function isDayBlocked(dayIso: string, blokade: BlokadaItem[]) {
  const current = parseIsoDate(dayIso);

  return blokade.find((b) => {
    const start = parseIsoDate(b.datumOd);
    const end = parseIsoDate(b.datumDo);
    return current >= start && current < end;
  });
}

function isBlockCheckoutDay(dayIso: string, blokade: BlokadaItem[]) {
  const current = parseIsoDate(dayIso);

  return blokade.find((b) => {
    const end = parseIsoDate(b.datumDo);

    return current.getTime() === end.getTime();
  });
}

function isBlockCheckinDay(dayIso: string, blokade: BlokadaItem[]) {
  const current = parseIsoDate(dayIso);

  return blokade.find((b) => {
    const start = parseIsoDate(b.datumOd);

    return current.getTime() === start.getTime();
  });
}

function getPrice(dayIso: string, cjenici: CjenikItem[]) {
  return findCjenik(dayIso, cjenici)?.cijenaNocenja ?? null;
}

function getMinStay(dayIso: string, cjenici: CjenikItem[]) {
  return findCjenik(dayIso, cjenici)?.minimalniBoravak ?? 2;
}

function nightsBetween(datumOd: string, datumDo: string) {
  const od = parseIsoDate(datumOd);
  const doDatuma = parseIsoDate(datumDo);
  return Math.round((doDatuma.getTime() - od.getTime()) / 86400000);
}

function isSelected(
  dayIso: string,
  selection: { datumOd: string; datumDo?: string } | null
) {
  if (!selection) return false;
  if (selection.datumOd === dayIso) return true;
  if (selection.datumDo === dayIso) return true;
  if (!selection.datumDo) return false;
  return dayIso > selection.datumOd && dayIso < selection.datumDo;
}

function slugFromObjekt(objektNaziv: string) {
  if (objektNaziv === "House Art") return "house-art";
  if (objektNaziv === "Luxury Apartments Marty") return "marty";
  if (objektNaziv === "Apartments Eva") return "eva";
  return "";
}

function objektFromSlug(slug: string | null) {
  if (slug === "house-art") return "House Art";
  if (slug === "marty") return "Luxury Apartments Marty";
  if (slug === "eva") return "Apartments Eva";
  return "";
}

export default function CalendarClient({
  jedinice,
}: {
  days: string[];
  monthLabel: string;
  prevMonth: string;
  nextMonth: string;
  jedinice: JedinicaItem[];
  dashboardSlike: DashboardSlikaItem[];
}) {
  const searchParams = useSearchParams();

  const adminMode = searchParams.get("admin") === "1";
  const t = useTranslations("Kalendar");
  const locale = useLocale();
  const tk = kalendarTekst(locale);
  const router = useRouter();
  const dodir = useRef<number | null>(null);
  const eur = (n: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

  const objekti = Array.from(new Set(jedinice.map((j) => j.objektNaziv)));

  const objektIzUrl = objektFromSlug(searchParams.get("objekt"));
  const pocetniObjekt =
    objektIzUrl && objekti.includes(objektIzUrl)
      ? objektIzUrl
      : objekti[0] || "";

  const [selectedObjekt, setSelectedObjekt] = useState(pocetniObjekt);
  const [selectedJedinicaId, setSelectedJedinicaId] = useState<string | null>(
    null
  );

  const [selection, setSelection] = useState<{
    datumOd: string;
    datumDo?: string;
  } | null>(null);

  const [adminSelection, setAdminSelection] = useState<{
    datumOd: string;
    datumDo?: string;
  } | null>(null);

  const [message, setMessage] = useState("");
  const [isSavingBlock, setIsSavingBlock] = useState(false);

  const objektSlug = slugFromObjekt(selectedObjekt);

  const monthHref = (month: string) => {
    const params = new URLSearchParams();
    params.set("month", month);
    if (objektSlug) params.set("objekt", objektSlug);
    if (adminMode) params.set("admin", "1");
    return `/kalendar?${params.toString()}#kalendar`;
  };

  const filtriraneJedinice = jedinice.filter(
    (j) => j.objektNaziv === selectedObjekt
  );

  const aktivnaJedinica =
    filtriraneJedinice.find((j) => j.id === selectedJedinicaId) ||
    filtriraneJedinice[0];


  // Bez ?month= kalendar se otvara na prvom mjesecu u kojem aktivna jedinica
  // ima barem jedan slobodan dan s cijenom (isti kriterij kao klik na dan).
  const mjesecIzUrl = searchParams.get("month");
  const currentMonth = useMemo(() => {
    if (mjesecIzUrl && /^\d{4}-\d{2}$/.test(mjesecIzUrl)) return mjesecIzUrl;
    const danas = toIso(new Date());
    if (!adminMode && aktivnaJedinica) {
      const d = parseIsoDate(danas);
      for (let i = 0; i < 730; i++, d.setDate(d.getDate() + 1)) {
        const iso = toIso(d);
        if (!isUnavailable(iso)) return iso.slice(0, 7);
      }
    }
    return danas.slice(0, 7);
    // isUnavailable ovisi samo o aktivnoj jedinici.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mjesecIzUrl, adminMode, aktivnaJedinica?.id]);

  const prevMonth = dodajMjesec(currentMonth, -1);
  const nextMonth = dodajMjesec(currentMonth, 1);

  const months = useMemo(
    () => [monthDays(currentMonth, 0, locale), monthDays(currentMonth, 1, locale)],
    [currentMonth, locale]
  );
  const daniUTjednu = useMemo(() => nazivDana(locale), [locale]);

  function hasMissingPriceOrBlockInRange(datumOd: string, datumDo: string) {
    if (!aktivnaJedinica) return true;

    const end = parseIsoDate(datumDo);
    const current = parseIsoDate(datumOd);

    while (current < end) {
      const iso = toIso(current);
      const price = getPrice(iso, aktivnaJedinica.cjenici);
      const booked = isDayOccupied(iso, aktivnaJedinica.rezervacije);
      const blocked = isDayBlocked(iso, aktivnaJedinica.blokade);

      if (!price || booked || blocked) return true;

      current.setDate(current.getDate() + 1);
    }

    return false;
  }

  function hasReservationInAdminRange(datumOd: string, datumDo: string) {
    if (!aktivnaJedinica) return true;

    const end = parseIsoDate(datumDo);
    const current = parseIsoDate(datumOd);

    while (current <= end) {
      const iso = toIso(current);
      const booked = isDayOccupied(iso, aktivnaJedinica.rezervacije);

      if (booked) return true;

      current.setDate(current.getDate() + 1);
    }

    return false;
  }

  function adminRangeMode() {
    if (!adminSelection?.datumOd || !adminSelection?.datumDo || !aktivnaJedinica)
      return null;

    const startBlocked = isDayBlocked(
      adminSelection.datumOd,
      aktivnaJedinica.blokade
    );

    return startBlocked ? "OPEN" : "CLOSE";
  }

  async function confirmAdminRange() {
    if (!adminSelection?.datumOd || !adminSelection?.datumDo || !aktivnaJedinica) {
      setMessage("Prvo odaberi OD i DO.");
      return;
    }

    if (hasReservationInAdminRange(adminSelection.datumOd, adminSelection.datumDo)) {
      setMessage(
        "Ne možeš zatvoriti ili otvoriti raspon u kojem postoji rezervacija."
      );
      return;
    }

    const mode = adminRangeMode();

    let razlog = "Ručno zatvoreno";

    if (mode === "CLOSE") {
      razlog =
        window.prompt("Razlog zatvaranja termina:", "Ručno zatvoreno") ||
        "Ručno zatvoreno";
    }

    setIsSavingBlock(true);

    const res = await fetch("/api/admin/blokade", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        jedinicaId: aktivnaJedinica.id,
        datumOd: adminSelection.datumOd,
        datumDo: adminSelection.datumDo,
        razlog,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setMessage(data.error || "Greška kod zatvaranja/otvaranja termina.");
      setIsSavingBlock(false);
      return;
    }

    window.location.reload();
  }

  function handleClick(dayIso: string) {
    if (!aktivnaJedinica) return;

    if (adminMode) {
      const booked = isDayOccupied(dayIso, aktivnaJedinica.rezervacije);
      const checkin = isCheckinDay(dayIso, aktivnaJedinica.rezervacije);

      if (booked && !checkin) {
        setMessage("Rezervirani dan se ne može dirati.");
        return;
      }

      if (!adminSelection || adminSelection.datumDo) {
        setAdminSelection({ datumOd: dayIso });
        setMessage("Odaberi završni datum.");
        return;
      }

      if (dayIso <= adminSelection.datumOd) {
        setAdminSelection({ datumOd: dayIso });
        setMessage("Odaberi završni datum.");
        return;
      }

      setAdminSelection({ ...adminSelection, datumDo: dayIso });
      setMessage("");
      return;
    }

    const price = getPrice(dayIso, aktivnaJedinica.cjenici);
    const booked = isDayOccupied(dayIso, aktivnaJedinica.rezervacije);
    const checkin = isCheckinDay(dayIso, aktivnaJedinica.rezervacije);
    const blocked = isDayBlocked(dayIso, aktivnaJedinica.blokade);
    const blockCheckin = isBlockCheckinDay(dayIso, aktivnaJedinica.blokade);
    const blockCheckout = isBlockCheckoutDay(dayIso, aktivnaJedinica.blokade);

    if (!price) return;
    if (booked && !checkin) return;
    if (blocked && !blockCheckin && !blockCheckout) return;

    if (!selection || selection.datumDo) {
      if (checkin || blockCheckin) return;
      setSelection({ datumOd: dayIso });
      return;
    }

    if (dayIso <= selection.datumOd) {
      if (checkin || blockCheckin) return;
      setSelection({ datumOd: dayIso });
      return;
    }

    if (hasMissingPriceOrBlockInRange(selection.datumOd, dayIso)) return;

    setSelection({ ...selection, datumDo: dayIso });
  }

  function totalPrice() {
    if (!selection?.datumDo || !aktivnaJedinica) return 0;

    let total = 0;
    const end = parseIsoDate(selection.datumDo);
    const current = parseIsoDate(selection.datumOd);

    while (current < end) {
      const price = getPrice(toIso(current), aktivnaJedinica.cjenici);
      if (price) total += price;
      current.setDate(current.getDate() + 1);
    }

    return total;
  }

  function selectedMinStay() {
    if (!selection?.datumOd || !aktivnaJedinica) return 2;
    return getMinStay(selection.datumOd, aktivnaJedinica.cjenici);
  }

  function canReserve() {
    if (!selection?.datumDo) return false;

    const nights = nightsBetween(selection.datumOd, selection.datumDo);

    return (
      nights >= selectedMinStay() &&
      !hasMissingPriceOrBlockInRange(selection.datumOd, selection.datumDo)
    );
  }

  function getNaziv(j: JedinicaItem) {
    if (j.objektNaziv === "House Art") return tk.cijelaKuca;
    if (j.objektNaziv === "Luxury Apartments Marty")
      return `${tk.apartman} ${j.naziv.replace("Marty ", "")}`;
    if (j.objektNaziv === "Apartments Eva")
      return `${tk.apartman} ${j.naziv.replace("Eva ", "")}`;
    return j.naziv;
  }

  function isUnavailable(dayIso: string) {
    if (!aktivnaJedinica) return true;

    const price = getPrice(dayIso, aktivnaJedinica.cjenici);
    const booked = isDayOccupied(dayIso, aktivnaJedinica.rezervacije);
    const checkin = isCheckinDay(dayIso, aktivnaJedinica.rezervacije);
    const blocked = isDayBlocked(dayIso, aktivnaJedinica.blokade);
    const blockCheckin = isBlockCheckinDay(dayIso, aktivnaJedinica.blokade);
    const blockCheckout = isBlockCheckoutDay(dayIso, aktivnaJedinica.blokade);

    if (!price) return true;
    if (booked && !checkin) return true;
    if (blocked && !blockCheckin && !blockCheckout) return true;
    return false;
  }

  function dayStyle(options: {
    booked: RezervacijaItem | undefined;
    blocked: BlokadaItem | undefined;
    price: number | null;
    selected: boolean;
    adminSelected: boolean;
    unavailable: boolean;
    splitCheckout: boolean;
  }) {
    const {
      booked,
      blocked,
      price,
      selected,
      adminSelected,
      unavailable,
      splitCheckout,
    } = options;

    if (splitCheckout) {
      return {
        backgroundColor: "#ffffff",
        borderColor: UI_COLORS.slobodnoBorder,
        color: UI_COLORS.brown,
      };
    }

    if (adminMode) {
      if (booked) {
        return {
          backgroundColor: UI_COLORS.zauzeto,
          borderColor: UI_COLORS.zauzetoBorder,
          color: "#ffffff",
          textShadow: "0 1px 2px rgba(0,0,0,0.35)",
        };
      }

      if (adminSelected) {
        return {
          backgroundColor: UI_COLORS.odabrano,
          borderColor: UI_COLORS.odabranoBorder,
          color: "#ffffff",
        };
      }

      if (blocked) {
        return {
          backgroundColor: UI_COLORS.blokirano,
          borderColor: UI_COLORS.blokiranoBorder,
          color: "#374151",
        };
      }

      if (price) {
        return {
          backgroundColor: UI_COLORS.slobodno,
          borderColor: UI_COLORS.slobodnoBorder,
          color: "#5b21b6",
        };
      }

      return {
        backgroundColor: "#f7f1e8",
        borderColor: "#eadfcd",
        color: "#9ca3af",
      };
    }

    if (selected) {
      return {
        backgroundColor: UI_COLORS.odabrano,
        borderColor: UI_COLORS.odabranoBorder,
        color: "#ffffff",
      };
    }

    if (unavailable) {
      return {
        backgroundColor: UI_COLORS.zauzeto,
        borderColor: UI_COLORS.zauzetoBorder,
        color: "#ffffff",
        textShadow: "0 1px 2px rgba(0,0,0,0.35)",
      };
    }

    return {
      backgroundColor: UI_COLORS.slobodno,
      borderColor: UI_COLORS.slobodnoBorder,
      color: "#5b21b6",
    };
  }

  // Javni izgled dana (samo boje — dostupnost odlučuju gornje funkcije).
  function javniStil(o: {
    price: number | null;
    selected: boolean;
    rub: boolean;
    unavailable: boolean;
    splitCheckout: boolean;
  }): React.CSSProperties {
    if (o.splitCheckout)
      return { backgroundColor: JAVNO.slobodno, borderColor: JAVNO.slobodnoBorder, color: UI_COLORS.brown };
    if (o.selected)
      return o.rub
        ? { backgroundColor: JAVNO.odabrano, borderColor: JAVNO.odabrano, color: "#ffffff" }
        : { backgroundColor: JAVNO.raspon, borderColor: JAVNO.rasponBorder, color: "#7a5a22" };
    if (o.unavailable && !o.price)
      return { backgroundColor: JAVNO.izvan, borderColor: JAVNO.izvanBorder, color: "#b9b1a6" };
    if (o.unavailable)
      return {
        backgroundColor: JAVNO.zauzeto,
        backgroundImage: JAVNO.srafura,
        borderColor: JAVNO.zauzetoBorder,
        color: "#a3938d",
      };
    return { backgroundColor: JAVNO.slobodno, borderColor: JAVNO.slobodnoBorder, color: UI_COLORS.brown };
  }

  const selectedAdminMode = adminRangeMode();


  const kartica =
    "rounded-2xl border border-[#efe6d8] bg-white p-5 shadow-[0_8px_30px_rgba(46,41,35,0.06)] md:p-6";

  return (
    <main
      className="min-h-screen bg-[#faf6ef] px-4 py-10 text-[#0b252b] md:px-8 md:py-14"
      style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}
    >
      <div className="mx-auto max-w-7xl">
        {adminMode && (
          <div className="mb-4 border border-[#ead8b8] bg-[#fff7e8] p-4 text-sm font-bold text-[#9b6b12] shadow-[0_10px_25px_rgba(0,0,0,0.06)]">
            Admin način: klikni OD i DO, provjeri obojani raspon, zatim klikni
            Potvrdi.
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-black">
              <span style={legend(UI_COLORS.slobodno, "#5b21b6")}>Slobodno</span>
              <span style={legend(UI_COLORS.zauzeto, "white")}>Zauzeto</span>
              <span style={legend(UI_COLORS.odabrano, "white")}>Odabrano</span>
            </div>
          </div>
        )}

        {message && (
          <div className="mb-4 border border-[#f0c3c1] bg-[#f8d7da] p-3 text-sm font-bold text-[#8a2d2b]">
            {message}
          </div>
        )}

        {/* Odabir objekta i jedinice: male kartice sa sličicom */}
        <div className="mb-10">
          <div className="flex flex-wrap gap-2">
            {objekti.map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => {
                  setSelectedObjekt(o);
                  setSelectedJedinicaId(null);
                  setSelection(null);
                  setAdminSelection(null);
                }}
                className={`cursor-pointer rounded-full border px-5 py-2 text-sm font-semibold transition ${o === selectedObjekt
                  ? "border-[#c79a57] bg-[#c79a57] text-white"
                  : "border-[#e3d7c3] bg-white/70 text-[#0b252b] hover:border-[#c79a57]"
                  }`}
              >
                {o}
              </button>
            ))}
          </div>

          <div className="mt-4 flex gap-3 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible">
            {filtriraneJedinice.map((j) => {
              const aktivna = j.id === aktivnaJedinica?.id;
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => {
                    setSelectedJedinicaId(j.id);
                    setSelection(null);
                    setAdminSelection(null);
                  }}
                  className={`flex shrink-0 cursor-pointer items-center gap-3 rounded-2xl border p-2 pr-4 text-left transition ${aktivna
                    ? "border-[#c79a57] bg-white shadow-[0_6px_18px_rgba(199,154,87,0.22)] ring-1 ring-[#c79a57]"
                    : "border-[#ece2d1] bg-white/60 hover:border-[#d9c49d] hover:bg-white"
                    }`}
                >
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#ece3d4]">
                    {j.slika && (
                      <Image
                        src={j.slika}
                        alt=""
                        fill
                        sizes="48px"
                        unoptimized={!optimizabilnaSlika(j.slika)}
                        className="object-cover"
                      />
                    )}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-[#0b252b]">{getNaziv(j)}</span>
                    <span className="block text-xs text-[#7d8689]">
                      {j.osnovniKapacitet}
                      {j.dodatniKapacitet ? `+${j.dodatniKapacitet}` : ""} · {tk.sobe}: {j.brojSpavacihSoba ?? "-"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {adminMode && adminSelection && (
          <div className="mb-4 border border-[#d9cfbf] bg-white p-4 text-sm shadow-[0_12px_35px_rgba(0,0,0,0.08)]">
            <div className="font-bold text-[#2e2923]">
              Odabrano: {adminSelection.datumOd}
              {adminSelection.datumDo
                ? ` — ${adminSelection.datumDo}`
                : " — odaberi DO"}
            </div>

            {adminSelection.datumDo && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={confirmAdminRange}
                  disabled={isSavingBlock}
                  className={`cursor-pointer px-4 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60 ${selectedAdminMode === "OPEN" ? "bg-gray-700" : "bg-[#c79a57]"
                    }`}
                >
                  {isSavingBlock
                    ? "Spremam..."
                    : selectedAdminMode === "OPEN"
                      ? "Potvrdi otvaranje"
                      : "Potvrdi zatvaranje"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdminSelection(null);
                    setMessage("");
                  }}
                  className="cursor-pointer border border-[#d9cfbf] bg-white px-4 py-2 font-bold text-[#2e2923]"
                >
                  Poništi
                </button>
              </div>
            )}
          </div>
        )}

        {adminMode ? (
          <>
        <div
          id="kalendar"
          className="scroll-mt-6 grid gap-5 lg:grid-cols-2"
          onTouchStart={(e) => {
            dodir.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (dodir.current === null) return;
            const dx = e.changedTouches[0].clientX - dodir.current;
            dodir.current = null;
            if (Math.abs(dx) > 60) router.push(monthHref(dx < 0 ? nextMonth : prevMonth));
          }}
        >
          {months.map((month, monthIndex) => {
            const cijeliIzvanSezone =
              !adminMode &&
              month.days.every((d) => !d || !getPrice(d, aktivnaJedinica.cjenici));
            const strelica =
              "flex h-10 w-10 items-center justify-center rounded-full border border-[#e6dccb] bg-white text-lg text-[#7a5a22] transition hover:border-[#c79a57] hover:bg-[#fbf5ea]";
            return (
            <div
              key={month.label}
              className={`${kartica} ${monthIndex === 1 ? "hidden lg:block" : ""}`}
            >
              <div className="mb-5 grid grid-cols-[40px_1fr_40px] items-center">
                {monthIndex === 0 ? (
                  <Link href={monthHref(prevMonth)} aria-label={tk.prethodni} className={strelica}>
                    ‹
                  </Link>
                ) : (
                  <div />
                )}

                <div className="text-center">
                  {cijeliIzvanSezone && (
                    <span className="mb-1 inline-block rounded-full bg-[#f2efea] px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a9084]">
                      {tk.izvanSezone}
                    </span>
                  )}
                  <h2 className={`${fontSerif.className} text-3xl capitalize leading-tight text-[#2e2923]`}>
                    {month.label}
                  </h2>
                </div>

                <Link
                  href={monthHref(nextMonth)}
                  aria-label={tk.sljedeci}
                  className={`${strelica} ${monthIndex === 0 ? "lg:invisible" : ""}`}
                >
                  ›
                </Link>
              </div>

              <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#a0927d]">
                {daniUTjednu.map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {month.days.map((dayIso, idx) => {
                  if (!dayIso) {
                    return <div key={idx} className="min-h-[52px] md:min-h-[62px]" />;
                  }

                  const booked = isDayOccupied(
                    dayIso,
                    aktivnaJedinica.rezervacije
                  );
                  const checkout = isCheckoutDay(
                    dayIso,
                    aktivnaJedinica.rezervacije
                  );
                  const checkin = isCheckinDay(
                    dayIso,
                    aktivnaJedinica.rezervacije
                  );
                  const blocked = isDayBlocked(dayIso, aktivnaJedinica.blokade);
                  const blockCheckout = isBlockCheckoutDay(
                    dayIso,
                    aktivnaJedinica.blokade
                  );
                  const blockCheckin = isBlockCheckinDay(
                    dayIso,
                    aktivnaJedinica.blokade
                  );
                  const price = getPrice(dayIso, aktivnaJedinica.cjenici);
                  const selected = isSelected(dayIso, selection);
                  const adminSelected = isSelected(dayIso, adminSelection);
                  const unavailable = isUnavailable(dayIso);
                  const isPast = isPastDate(dayIso);
                  const today = isToday(dayIso);

                  const isMiddleBooked = !!booked && !checkin;
                  const isMiddleBlocked =
                    !!blocked && !blockCheckin && !blockCheckout;

                  const splitCheckout =
                    (!!checkout ||
                      !!blockCheckout ||
                      !!checkin ||
                      !!blockCheckin) &&
                    !isMiddleBooked &&
                    !isMiddleBlocked &&
                    !!price &&
                    !selected &&
                    !adminSelected;

                  const splitDirection: "checkout" | "checkin" =
                    checkout || blockCheckout ? "checkout" : "checkin";

                  const rub =
                    selected &&
                    (dayIso === selection?.datumOd || dayIso === selection?.datumDo);
                  const zauzetJavno = !adminMode && unavailable && !!price && !selected && !splitCheckout;

                  const title = adminMode
                    ? booked && !checkin
                      ? imeGosta(booked)
                        ? `Rezervirano: ${imeGosta(booked)}`
                        : t("zauzeto")
                      : checkout
                        ? `Odlazak${imeGosta(checkout) ? `: ${imeGosta(checkout)}` : ""} • slobodno za novi ulazak • €${price}`
                        : blockCheckout && !blocked && price
                          ? `Odlazak (${opisBlokade(blockCheckout)}) • slobodno za novi ulazak • €${price}`
                          : checkin && price
                            ? `Dolazak${imeGosta(checkin) ? `: ${imeGosta(checkin)}` : ""} • slobodno za odlazak prethodnog • €${price}`
                            : blockCheckin && !isMiddleBlocked && price
                              ? `Dolazak (${opisBlokade(blockCheckin)}) • slobodno za odlazak prethodnog • €${price}`
                              : blocked
                                ? `Zatvoreno: ${opisBlokade(blocked)}`
                                : price
                                  ? `Slobodno • €${price}`
                                  : "Nema cijene"
                    : booked && !checkin
                      ? tk.zauzeto
                      : (checkout || (blockCheckout && !blocked)) && price
                        ? `${tk.odlazakTip} • ${eur(price)}`
                        : (checkin || (blockCheckin && !isMiddleBlocked)) && price
                          ? `${tk.dolazakTip} • ${eur(price)}`
                          : unavailable
                            ? price
                              ? tk.zauzeto
                              : tk.izvanSezone
                            : `${tk.slobodnoTip} • ${eur(price ?? 0)}`;

                  const style: React.CSSProperties = isPast
                    ? {
                      backgroundColor: "transparent",
                      borderColor: "transparent",
                      color: "transparent",
                    }
                    : adminMode
                      ? dayStyle({
                        booked,
                        blocked,
                        price,
                        selected,
                        adminSelected,
                        unavailable,
                        splitCheckout,
                      })
                      : javniStil({ price, selected, rub, unavailable, splitCheckout });

                  const slobodnaBoja = adminMode ? UI_COLORS.slobodno : JAVNO.slobodno;
                  const zauzetaPozadina: React.CSSProperties = adminMode
                    ? { backgroundColor: UI_COLORS.zauzeto }
                    : { backgroundColor: JAVNO.zauzeto, backgroundImage: JAVNO.srafura };

                  return (
                    <button
                      key={dayIso}
                      type="button"
                      disabled={isPast || (!!booked && !checkin) || (!adminMode && unavailable)}
                      onClick={() => {
                        if (isPast) return;
                        handleClick(dayIso);
                      }}
                      title={isPast ? undefined : title}
                      className="relative min-h-[52px] cursor-pointer overflow-hidden rounded-lg border p-1.5 text-xs transition enabled:hover:border-[#c79a57] disabled:cursor-not-allowed md:min-h-[62px]"
                      style={{
                        ...style,
                        ...(today && !isPast
                          ? {
                            boxShadow: "inset 0 0 0 1.5px #c79a57",
                          }
                          : {}),
                      }}
                    >
                      {splitCheckout && !isPast && (
                        <>
                          <span
                            className="absolute inset-0"
                            style={{
                              ...(splitDirection === "checkin"
                                ? { backgroundColor: slobodnaBoja }
                                : zauzetaPozadina),
                              clipPath: "polygon(0 0, 0 100%, 100% 0)",
                            }}
                          />
                          <span
                            className="absolute inset-0"
                            style={{
                              ...(splitDirection === "checkin"
                                ? zauzetaPozadina
                                : { backgroundColor: slobodnaBoja }),
                              clipPath: "polygon(100% 0, 100% 100%, 0 100%)",
                            }}
                          />
                        </>
                      )}

                      <div className="relative z-10 flex h-full min-h-[38px] flex-col justify-between md:min-h-[48px]">
                        <div className={`text-left text-sm font-semibold md:text-[15px] ${zauzetJavno ? "line-through decoration-1" : ""}`}>
                          {!isPast ? Number(dayIso.slice(-2)) : ""}
                        </div>

                        <div className="text-right text-[10px] leading-tight md:text-[11px]">
                          {isPast
                            ? ""
                            : adminMode
                              ? booked
                                ? "REZ"
                                : blocked
                                  ? "ZAT"
                                  : price
                                    ? `€${price}`
                                    : "-"
                              : unavailable
                                ? ""
                                : price
                                  ? <span className={rub ? "text-white" : "text-[#9b7a4c]"}>{eur(price)}</span>
                                  : ""}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            );
          })}
        </div>

          </>
        ) : (
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-10">
            <div className="min-w-0">
              {/* Što gost bira: fotografija + naziv + kapacitet odabrane jedinice */}
              <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative h-52 w-full shrink-0 overflow-hidden rounded-2xl bg-[#ece3d4] sm:h-40 sm:w-64">
                  {aktivnaJedinica.slika && (
                    <Image
                      src={aktivnaJedinica.slika}
                      alt={`${selectedObjekt} — ${getNaziv(aktivnaJedinica)}`}
                      fill
                      sizes="(min-width: 640px) 256px, 100vw"
                      unoptimized={!optimizabilnaSlika(aktivnaJedinica.slika)}
                      className="object-cover"
                    />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#a8834a]">{selectedObjekt}</p>
                  <h2 className={`${fontSerif.className} mt-1 text-4xl leading-tight text-[#0b252b]`}>
                    {getNaziv(aktivnaJedinica)}
                  </h2>
                  <p className="mt-2 text-sm text-[#5d6a6d]">
                    {tk.kapacitet(aktivnaJedinica.osnovniKapacitet, aktivnaJedinica.dodatniKapacitet)}
                    {aktivnaJedinica.brojSpavacihSoba ? ` · ${tk.sobe}: ${aktivnaJedinica.brojSpavacihSoba}` : ""}
                    {aktivnaJedinica.brojKupaona ? ` · ${tk.kupaone}: ${aktivnaJedinica.brojKupaona}` : ""}
                  </p>
                </div>
              </div>

              <div
                id="kalendar"
                className="scroll-mt-6 grid gap-x-12 gap-y-10 xl:grid-cols-2"
                onTouchStart={(e) => {
                  dodir.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (dodir.current === null) return;
                  const dx = e.changedTouches[0].clientX - dodir.current;
                  dodir.current = null;
                  if (Math.abs(dx) > 60) router.push(monthHref(dx < 0 ? nextMonth : prevMonth));
                }}
              >
                {months.map((month, monthIndex) => {
                  const cijeliIzvanSezone = month.days.every(
                    (d) => !d || !getPrice(d, aktivnaJedinica.cjenici),
                  );
                  const strelica =
                    "flex h-10 w-10 items-center justify-center rounded-full border border-[#e3d7c3] text-xl text-[#8a6a35] transition hover:border-[#c79a57] hover:bg-white";
                  return (
                    <div key={month.label} className={monthIndex === 1 ? "hidden xl:block" : ""}>
                      <div className="mb-6 grid grid-cols-[40px_1fr_40px] items-center">
                        {monthIndex === 0 ? (
                          <Link href={monthHref(prevMonth)} aria-label={tk.prethodni} className={strelica}>
                            ‹
                          </Link>
                        ) : (
                          <div />
                        )}
                        <div className="text-center">
                          <h3 className={`${fontSerif.className} text-4xl capitalize leading-none text-[#0b252b]`}>
                            {month.label}
                          </h3>
                          {cijeliIzvanSezone && (
                            <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#b3aa9c]">
                              {tk.izvanSezone}
                            </p>
                          )}
                        </div>
                        <Link
                          href={monthHref(nextMonth)}
                          aria-label={tk.sljedeci}
                          className={`${strelica} ${monthIndex === 0 ? "xl:invisible" : ""}`}
                        >
                          ›
                        </Link>
                      </div>

                      <div className="mb-2 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-[#b3aa9c]">
                        {daniUTjednu.map((d) => (
                          <div key={d}>{d}</div>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-y-1">
                        {month.days.map((dayIso, idx) => {
                          if (!dayIso) return <div key={idx} className="h-[66px]" />;

                          const booked = isDayOccupied(dayIso, aktivnaJedinica.rezervacije);
                          const checkout = isCheckoutDay(dayIso, aktivnaJedinica.rezervacije);
                          const checkin = isCheckinDay(dayIso, aktivnaJedinica.rezervacije);
                          const blocked = isDayBlocked(dayIso, aktivnaJedinica.blokade);
                          const blockCheckout = isBlockCheckoutDay(dayIso, aktivnaJedinica.blokade);
                          const blockCheckin = isBlockCheckinDay(dayIso, aktivnaJedinica.blokade);
                          const price = getPrice(dayIso, aktivnaJedinica.cjenici);
                          const unavailable = isUnavailable(dayIso);
                          const isPast = isPastDate(dayIso);
                          const today = isToday(dayIso);
                          const isMiddleBlocked = !!blocked && !blockCheckin && !blockCheckout;

                          const jeDolazak = selection?.datumOd === dayIso;
                          const jeOdlazak = selection?.datumDo === dayIso;
                          const uRasponu =
                            !!selection?.datumDo && dayIso > selection.datumOd && dayIso < selection.datumDo;
                          const prijelaz =
                            !unavailable && !!price && (!!checkout || !!blockCheckout || !!checkin || !!blockCheckin);

                          const title = isPast
                            ? undefined
                            : booked && !checkin
                              ? tk.zauzeto
                              : (checkout || (blockCheckout && !blocked)) && price
                                ? `${tk.odlazakTip} • ${eur(price)}`
                                : (checkin || (blockCheckin && !isMiddleBlocked)) && price
                                  ? `${tk.dolazakTip} • ${eur(price)}`
                                  : unavailable
                                    ? price
                                      ? tk.zauzeto
                                      : tk.izvanSezone
                                    : `${tk.slobodnoTip} • ${eur(price ?? 0)}`;

                          const zauzetBroj = !isPast && unavailable && !!price;
                          const izvan = !isPast && unavailable && !price;

                          const krug = jeDolazak || jeOdlazak
                            ? "bg-[#c79a57] text-white shadow-[0_4px_12px_rgba(199,154,87,0.35)]"
                            : uRasponu
                              ? "text-[#6f5226]"
                              : isPast
                                ? "text-[#ddd5c9]"
                                : izvan
                                  ? "text-[#cdc5b8]"
                                  : zauzetBroj
                                    ? "text-[#c3bab0] line-through decoration-[#c3bab0]"
                                    : "text-[#0b252b] group-hover:bg-[#c79a57]/12 group-hover:ring-1 group-hover:ring-[#c79a57]";

                          return (
                            <button
                              key={dayIso}
                              type="button"
                              disabled={isPast || (!!booked && !checkin) || unavailable}
                              onClick={() => {
                                if (isPast) return;
                                handleClick(dayIso);
                              }}
                              title={title}
                              className="group relative flex h-[66px] flex-col items-center disabled:cursor-default"
                            >
                              {/* mekana zlatna traka odabranog raspona */}
                              {selection?.datumDo && (uRasponu || jeDolazak || jeOdlazak) && (
                                <span
                                  aria-hidden
                                  className={`absolute top-0 h-11 bg-[#f3e4c8] ${
                                    jeDolazak ? "left-1/2 right-0" : jeOdlazak ? "left-0 right-1/2" : "inset-x-0"
                                  }`}
                                />
                              )}
                              <span
                                className={`relative flex h-11 w-11 items-center justify-center rounded-full text-[15px] font-semibold transition ${krug}`}
                                style={
                                  prijelaz && !jeDolazak && !jeOdlazak && !uRasponu
                                    ? {
                                        backgroundImage:
                                          checkout || blockCheckout
                                            ? "linear-gradient(135deg, #ece4d6 50%, transparent 50%)"
                                            : "linear-gradient(135deg, transparent 50%, #ece4d6 50%)",
                                      }
                                    : undefined
                                }
                              >
                                {Number(dayIso.slice(-2))}
                                {today && !jeDolazak && !jeOdlazak && (
                                  <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#c79a57]" />
                                )}
                              </span>
                              <span className="relative mt-0.5 h-4 text-[10px] leading-4 text-[#9a9a92]">
                                {!isPast && !unavailable && price ? eur(price) : ""}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#5d6a6d]">
                <span className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold text-[#0b252b] ring-1 ring-[#e3d7c3]">12</span>
                  {tk.slobodno}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-[#c3bab0] line-through">12</span>
                  {tk.zauzeto}
                </span>
                <span className="flex items-center gap-2">
                  <span
                    className="h-6 w-6 rounded-full"
                    style={{ backgroundImage: "linear-gradient(135deg, #ece4d6 50%, transparent 50%)", boxShadow: "inset 0 0 0 1px #e3d7c3" }}
                  />
                  {tk.dolazakOdlazak}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-[#cdc5b8]">12</span>
                  {tk.izvanSezone}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-[#c79a57]" />
                  <span className="-ml-3 h-3 w-6 bg-[#f3e4c8]" />
                  {tk.odabrano}
                </span>
              </div>
            </div>

            {/* Sažetak: desno na desktopu (sticky), ispod kalendara na mobitelu */}
            <aside className="mt-10 lg:sticky lg:top-6 lg:mt-0">
              <div className="overflow-hidden rounded-2xl border border-[#ece2d1] bg-white shadow-[0_12px_40px_rgba(11,37,43,0.08)]">
                <div className="flex items-center gap-4 border-b border-[#f1e9dc] p-4">
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#ece3d4]">
                    {aktivnaJedinica.slika && (
                      <Image
                        src={aktivnaJedinica.slika}
                        alt=""
                        fill
                        sizes="80px"
                        unoptimized={!optimizabilnaSlika(aktivnaJedinica.slika)}
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold uppercase tracking-[0.18em] text-[#a8834a]">{selectedObjekt}</p>
                    <p className="font-bold text-[#0b252b]">{getNaziv(aktivnaJedinica)}</p>
                  </div>
                </div>

                <div className="p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#a8834a]">{tk.vasBoravak}</p>

                  <div className="mt-3 grid grid-cols-2 overflow-hidden rounded-xl border border-[#ece2d1]">
                    <div className="border-r border-[#ece2d1] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9a9a92]">{tk.dolazak}</p>
                      <p className="mt-1 font-semibold text-[#0b252b]">
                        {selection ? parseIsoDate(selection.datumOd).toLocaleDateString(locale, { day: "numeric", month: "short" }) : "—"}
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9a9a92]">{tk.odlazak}</p>
                      <p className="mt-1 font-semibold text-[#0b252b]">
                        {selection?.datumDo ? parseIsoDate(selection.datumDo).toLocaleDateString(locale, { day: "numeric", month: "short" }) : "—"}
                      </p>
                    </div>
                  </div>

                  {!selection?.datumDo ? (
                    <p className={`${fontSerif.className} mt-5 text-2xl leading-snug text-[#0b252b]`}>
                      {selection ? tk.odaberiOdlazak : tk.odaberiDolazak}
                    </p>
                  ) : (
                    <>
                      <div className="mt-5 flex items-baseline justify-between text-sm text-[#5d6a6d]">
                        <span>{tk.noci}</span>
                        <span className="font-semibold text-[#0b252b]">
                          {nightsBetween(selection.datumOd, selection.datumDo)}
                        </span>
                      </div>
                      <div className="mt-3 flex items-baseline justify-between border-t border-[#f1e9dc] pt-3">
                        <span className="text-sm text-[#5d6a6d]">{tk.ukupno}</span>
                        <span className={`${fontSerif.className} text-4xl text-[#0b252b]`}>{eur(totalPrice())}</span>
                      </div>
                      {canReserve() ? (
                        <Link
                          href={`/rezervacije/nova?jedinicaId=${aktivnaJedinica.id}&datumOd=${selection.datumOd}&datumDo=${selection.datumDo}&iznosUkupno=${totalPrice()}`}
                          className="mt-5 block rounded-xl bg-[#c79a57] px-6 py-3.5 text-center font-bold text-white transition hover:brightness-95"
                        >
                          {tk.rezerviraj}
                        </Link>
                      ) : (
                        <p className="mt-5 rounded-xl bg-[#f6f1e8] px-4 py-3 text-center text-sm font-semibold text-[#8a6a35]">
                          {tk.nedovoljnoNoci} · {tk.minBoravak(selectedMinStay())}
                        </p>
                      )}
                    </>
                  )}

                  {selection && (
                    <button
                      type="button"
                      onClick={() => setSelection(null)}
                      className="mt-4 w-full text-center text-sm text-[#8a8a82] underline-offset-4 hover:underline"
                    >
                      {tk.ponisti}
                    </button>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

    </main>
  );
}

function legend(bg: string, color: string): React.CSSProperties {
  return {
    background: bg,
    color,
    padding: "7px 10px",
    border: "1px solid rgba(255,255,255,0.35)",
    boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
  };
}