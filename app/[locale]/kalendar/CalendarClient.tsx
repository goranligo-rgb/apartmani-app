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

// Zamjenska hero slika (kad objekt nema slika označenih za dashboard).
// Stare datoteke (2-4-malinska.webp, krk-malinska-hd.jpg) obrisane su u
// 05f0a22 → koriste se optimizirane hero slike s početne.
function getHeroImage(objektNaziv: string) {
  if (objektNaziv === "House Art") return "/images/hero2.webp";
  if (objektNaziv === "Luxury Apartments Marty") return "/images/hero3.webp";
  if (objektNaziv === "Apartments Eva") return "/images/hero4.webp";
  return "/images/hero1.webp";
}

function opisObjekta(objektNaziv: string) {
  if (objektNaziv === "House Art") return "Privatna kuća za obiteljski odmor";
  if (objektNaziv === "Luxury Apartments Marty")
    return "Apartmani s bazenom u Malinskoj";
  if (objektNaziv === "Apartments Eva")
    return "Tri apartmana za miran obiteljski odmor";
  return "Smještaj u Malinskoj";
}

export default function CalendarClient({
  jedinice,
  dashboardSlike,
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

  const heroSlike = dashboardSlike
    .filter((s) => s.objektNaziv === selectedObjekt)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const heroFallback = getHeroImage(selectedObjekt);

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

  const jediniceGridClass =
    selectedObjekt === "Luxury Apartments Marty"
      ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

  const kartica =
    "rounded-2xl border border-[#efe6d8] bg-white p-5 shadow-[0_8px_30px_rgba(46,41,35,0.06)] md:p-6";

  return (
    <main
      className="min-h-screen px-4 py-5 md:px-8"
      style={{
        background:
          "linear-gradient(180deg, #f6f1e8 0%, #efe6d8 50%, #eadfce 100%)",
        fontFamily: "Calibri, Segoe UI, Arial, sans-serif",
      }}
    >
      <div className="mx-auto max-w-7xl">
        <section className="relative mb-5 min-h-[390px] overflow-hidden border border-white/70 bg-black shadow-[0_18px_45px_rgba(0,0,0,0.20)]">
          <div className="absolute inset-0 overflow-hidden">
            {heroSlike.length > 0 ? (
              heroSlike.map((slika, index) => (
                <div
                  key={`${selectedObjekt}-${slika.id}`}
                  className="absolute inset-0 hero-slide"
                  style={{
                    animationDelay: `${index * 6}s`,
                  }}
                >
                  <Image
                    src={slika.url}
                    unoptimized={!optimizabilnaSlika(slika.url)}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 1280px, 100vw"
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "auto"}
                    className="object-cover object-center"
                  />
                </div>
              ))
            ) : (
              <div
                key={selectedObjekt}
                className="absolute inset-0 hero-image"
              >
                <Image
                  src={heroFallback}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 1280px, 100vw"
                  fetchPriority="high"
                  className="object-cover object-center"
                />
              </div>
            )}
          </div>

          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/38 to-black/10" />

          <div className="relative z-10 flex min-h-[390px] flex-col justify-between p-5 text-white md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.32em] text-[#d6b36a]">
                  {tk.eyebrow}
                </p>

                <h1 className="mt-4 text-5xl font-black leading-none md:text-7xl">
                  {tk.naslov}
                </h1>

                <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/90 md:text-lg">
                  {tk.uvod}
                </p>
              </div>

              <Link
                href={adminMode ? "/admin" : "/"}
                className="cursor-pointer border border-white/40 bg-white/10 px-4 py-3 text-sm font-black text-white backdrop-blur transition hover:bg-white/20"
              >
                {adminMode ? "← Admin" : tk.natrag}
              </Link>
            </div>

            <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
              <div className="max-w-2xl border border-white/25 bg-black/35 p-5 backdrop-blur">
                <div className="text-xs font-black uppercase tracking-[0.25em] text-[#d6b36a]">
                  {tk.odabraniObjekt}
                </div>

                <div className="mt-2 text-3xl font-black">{selectedObjekt}</div>

                <div className="mt-1 text-base text-white/80">
                  {adminMode ? opisObjekta(selectedObjekt) : tk.opis[selectedObjekt as keyof typeof tk.opis] ?? opisObjekta(selectedObjekt)}
                </div>
              </div>

              {adminMode && (
              <div className="flex flex-wrap gap-2 text-xs font-black">
                <span style={legend(UI_COLORS.slobodno, "#5b21b6")}>
                  Slobodno
                </span>
                <span style={legend(UI_COLORS.zauzeto, "white")}>
                  Zauzeto
                </span>
                <span style={legend(UI_COLORS.odabrano, "white")}>
                  Odabrano
                </span>
              </div>
              )}
            </div>
          </div>
        </section>

        {adminMode && (
          <div className="mb-4 border border-[#ead8b8] bg-[#fff7e8] p-4 text-sm font-bold text-[#9b6b12] shadow-[0_10px_25px_rgba(0,0,0,0.06)]">
            Admin način: klikni OD i DO, provjeri obojani raspon, zatim klikni
            Potvrdi.
          </div>
        )}

        {message && (
          <div className="mb-4 border border-[#f0c3c1] bg-[#f8d7da] p-3 text-sm font-bold text-[#8a2d2b]">
            {message}
          </div>
        )}

        <section className={`mb-5 ${kartica}`}>
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9b7a4c]">
              {tk.objekti}
            </p>
            <h2 className={`${fontSerif.className} mt-1 text-3xl text-[#2e2923]`}>
              {tk.odaberiteObjekt}
            </h2>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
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
                className={`cursor-pointer rounded-xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(46,41,35,0.08)] ${o === selectedObjekt
                  ? "border-[#c79a57] bg-[#c79a57] text-white shadow-[0_8px_20px_rgba(199,154,87,0.25)]"
                  : "border-[#eee5d6] bg-[#fdfaf5] text-[#2e2923]"
                  }`}
              >
                <div className="text-lg font-bold">{o}</div>
                <div className="mt-1 text-sm opacity-85">{adminMode ? opisObjekta(o) : tk.opis[o as keyof typeof tk.opis] ?? opisObjekta(o)}</div>
              </button>
            ))}
          </div>
        </section>

        <section className={`mb-5 ${kartica}`}>
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9b7a4c]">
              {tk.jedinice}
            </p>
            <h2 className={`${fontSerif.className} mt-1 text-3xl text-[#2e2923]`}>
              {selectedObjekt}
            </h2>
          </div>

          <div className={jediniceGridClass}>
            {filtriraneJedinice.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => {
                  setSelectedJedinicaId(j.id);
                  setSelection(null);
                  setAdminSelection(null);
                }}
                className={`cursor-pointer rounded-xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(46,41,35,0.08)] ${j.id === aktivnaJedinica?.id
                  ? "border-[#0b252b] bg-[#0b252b] text-white shadow-[0_8px_20px_rgba(11,37,43,0.22)]"
                  : "border-[#eee5d6] bg-[#fdfaf5] text-[#2e2923]"
                  }`}
              >
                <div className="text-base font-bold">{getNaziv(j)}</div>

                <div className="mt-3 space-y-1 text-xs opacity-90">
                  <div>{tk.kapacitet(j.osnovniKapacitet, j.dodatniKapacitet)}</div>
                  <div>{tk.sobe}: {j.brojSpavacihSoba ?? "-"}</div>
                  <div>{tk.kupaone}: {j.brojKupaona ?? "-"}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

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

        {!adminMode && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 rounded-2xl px-2 py-3 text-sm text-[#6f665a]">
            {[
              { oznaka: tk.slobodno, stil: { backgroundColor: JAVNO.slobodno, borderColor: JAVNO.slobodnoBorder } },
              { oznaka: tk.zauzeto, stil: { backgroundColor: JAVNO.zauzeto, backgroundImage: JAVNO.srafura, borderColor: JAVNO.zauzetoBorder } },
              {
                oznaka: tk.dolazakOdlazak,
                stil: {
                  backgroundImage: `linear-gradient(135deg, ${JAVNO.slobodno} 50%, transparent 50%), ${JAVNO.srafura}`,
                  backgroundColor: JAVNO.zauzeto,
                  borderColor: JAVNO.slobodnoBorder,
                },
              },
              { oznaka: tk.izvanSezone, stil: { backgroundColor: JAVNO.izvan, borderColor: JAVNO.izvanBorder } },
              { oznaka: tk.odabrano, stil: { backgroundColor: JAVNO.odabrano, borderColor: JAVNO.odabrano } },
            ].map((l) => (
              <span key={l.oznaka} className="flex items-center gap-2">
                <span className="inline-block h-5 w-5 rounded-md border" style={l.stil} />
                {l.oznaka}
              </span>
            ))}
          </div>
        )}

        {!adminMode && selection?.datumDo && (
          <section className={`mt-5 ${kartica}`}>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#9b7a4c]">
                  {tk.odabraniTermin}
                </div>

                <div className={`${fontSerif.className} mt-2 text-3xl text-[#2e2923]`}>
                  {parseIsoDate(selection.datumOd).toLocaleDateString(locale, { day: "numeric", month: "long" })} —{" "}
                  {parseIsoDate(selection.datumDo).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}
                </div>

                <div className="mt-2 text-sm text-[#6f665a]">
                  {tk.noci}: {nightsBetween(selection.datumOd, selection.datumDo)} ·{" "}
                  {tk.minBoravak(selectedMinStay())}
                </div>
              </div>

              <div className="text-left md:text-right">
                <div className="text-sm font-bold text-[#6f665a]">{tk.ukupno}</div>

                <div className="text-4xl font-black text-[#2e2923]">
                  {eur(totalPrice())}
                </div>
              </div>
            </div>

            {canReserve() ? (
              <Link
                href={`/rezervacije/nova?jedinicaId=${aktivnaJedinica.id}&datumOd=${selection.datumOd}&datumDo=${selection.datumDo}&iznosUkupno=${totalPrice()}`}
                className="mt-5 inline-block cursor-pointer rounded-lg bg-[#c79a57] px-7 py-3 font-bold text-white transition hover:brightness-95"
              >
                {tk.rezerviraj}
              </Link>
            ) : (
              <div className="mt-5 inline-block rounded-lg bg-[#ece7df] px-7 py-3 font-bold text-[#8a8176]">
                {tk.nedovoljnoNoci}
              </div>
            )}
          </section>
        )}
      </div>

      <style>{`
        .hero-image {
          transform: scale(1.08);
          animation: heroTravelSmooth 36s ease-in-out infinite alternate;
          will-change: transform;
        }

        .hero-slide {
          opacity: 0;
          transform: scale(1.08);
          animation: heroSlider ${Math.max(18, heroSlike.length * 6)}s ease-in-out infinite;
          will-change: opacity, transform;
        }

        .hero-slide:first-child {
          opacity: 1;
        }

        @keyframes heroSlider {
          0% {
            opacity: 0;
            transform: scale(1.08) translate3d(-1.2%, 0, 0);
          }
          8% {
            opacity: 1;
          }
          32% {
            opacity: 1;
          }
          42% {
            opacity: 0;
            transform: scale(1.13) translate3d(1.2%, 0, 0);
          }
          100% {
            opacity: 0;
          }
        }

        @keyframes heroTravelSmooth {
          0% {
            transform: scale(1.08) translate3d(-1.2%, 0, 0);
          }
          100% {
            transform: scale(1.13) translate3d(1.2%, 0, 0);
          }
        }
      `}</style>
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