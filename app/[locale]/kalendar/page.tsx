import { prisma } from "@/lib/prisma";
import { K, naslovneSlike } from "@/lib/naslovne-slike";
import { adminSessionOk } from "@/lib/admin-auth";
import { STATUSI_KOJI_ZAUZIMAJU } from "@/lib/zauzeca";
import CalendarClient from "./CalendarClient";
import RezervacijaHero from "@/components/RezervacijaHero";

type SearchParams = Promise<{
  month?: string;
  admin?: string;
}>;

function toLocalIso(date: Date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseMonth(value?: string) {
  if (!value) return new Date();

  const [y, m] = value.split("-").map(Number);
  if (!y || !m) return new Date();

  return new Date(y, m - 1, 1);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function monthKey(date: Date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  return `${y}-${m}`;
}

function getDaysOfMonth(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const last = new Date(year, month + 1, 0).getDate();

  return Array.from({ length: last }, (_, i) =>
    toLocalIso(new Date(year, month, i + 1))
  );
}

export default async function KalendarPage(props: {
  searchParams: SearchParams;
}) {
  const searchParams = await props.searchParams;

  // Javna stranica: podaci o gostima i razlozi blokada idu klijentu SAMO uz
  // ?admin=1 I valjanu admin sesiju. Bez toga klijent dobiva samo datume.
  const adminSesija =
    searchParams.admin === "1" && (await adminSessionOk());

  const currentMonth = parseMonth(searchParams.month);
  const days = getDaysOfMonth(currentMonth);

  const monthLabel = currentMonth.toLocaleDateString("hr-HR", {
    month: "long",
    year: "numeric",
  });

  const prevMonth = monthKey(addMonths(currentMonth, -1));
  const nextMonth = monthKey(addMonths(currentMonth, 1));

  // Samo termini od prije mjesec dana nadalje — starija povijest ne treba
  // javnom kalendaru (prošli dani su ionako sivi i neodabirljivi).
  const odDatuma = new Date();
  odDatuma.setMonth(odDatuma.getMonth() - 1);
  odDatuma.setHours(0, 0, 0, 0);

  const odDatumaFilter = { datumDo: { gte: odDatuma } };

  const [jediniceRaw, dashboardSlikeRaw] = await Promise.all([
    prisma.jedinica.findMany({
      where: {
        aktivna: true,
      },
      select: {
        id: true,
        naziv: true,
        osnovniKapacitet: true,
        dodatniKapacitet: true,
        brojSpavacihSoba: true,
        brojKupaona: true,
        objekt: { select: { naziv: true } },
        cjenici: {
          where: {
            aktivno: true,
            ...odDatumaFilter,
          },
          select: {
            id: true,
            datumOd: true,
            datumDo: true,
            cijenaNocenja: true,
            minimalniBoravak: true,
          },
          orderBy: {
            datumOd: "asc",
          },
        },
        rezervacije: {
          // Whitelist statusa (vidi lib/zauzeca.ts) umjesto `not: "OTKAZANO"`.
          where: {
            status: {
              in: [...STATUSI_KOJI_ZAUZIMAJU],
            },
            obrisanoAt: null,
            ...odDatumaFilter,
          },
          // Nikad `gost` ovdje — imena se za admina dohvaćaju zasebno ispod.
          select: {
            id: true,
            status: true,
            datumOd: true,
            datumDo: true,
            blokadaId: true,
          },
          orderBy: {
            datumOd: "asc",
          },
        },
        blokade: {
          where: {
            aktivna: true,
            ...odDatumaFilter,
          },
          select: {
            id: true,
            datumOd: true,
            datumDo: true,
            razlog: true,
            izvor: true,
          },
          orderBy: {
            datumOd: "asc",
          },
        },
        blokadeVanjskogKalendara: {
          where: odDatumaFilter,
          select: {
            id: true,
            datumOd: true,
            datumDo: true,
            naslov: true,
            izvor: true,
          },
          orderBy: {
            datumOd: "asc",
          },
        },
      },
      orderBy: [
        { objekt: { naziv: "asc" } },
        { sortOrder: "asc" },
        { naziv: "asc" },
      ],
    }),
    prisma.slikaObjekta.findMany({
      where: {
        aktivna: true,
        prikaziNaDashboardu: true,
        objektId: {
          not: null,
        },
      },
      select: {
        id: true,
        url: true,
        sortOrder: true,
        objekt: { select: { naziv: true } },
      },
      orderBy: {
        sortOrder: "asc",
      },
    }),
  ]);

  // Fotografija jedinice: prva aktivna slika jedinice po redoslijedu iz admina;
  // ako je nema, prva "dashboard" slika objekta.
  const slikeJedinica = await prisma.slikaObjekta.findMany({
    where: { aktivna: true, jedinicaId: { in: jediniceRaw.map((j) => j.id) } },
    select: { url: true, jedinicaId: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const slikaJedinice = new Map<string, string>();
  for (const s of slikeJedinica) {
    if (s.jedinicaId && !slikaJedinice.has(s.jedinicaId)) slikaJedinice.set(s.jedinicaId, s.url);
  }

  const izborJedinica = await naslovneSlike(jediniceRaw.map((j) => K.jedinica(j.id)));

  const imenaGostiju = new Map<string, { ime: string; prezime: string }>();

  if (adminSesija) {
    const sGostom = await prisma.rezervacija.findMany({
      where: {
        id: { in: jediniceRaw.flatMap((j) => j.rezervacije.map((r) => r.id)) },
      },
      select: { id: true, gost: { select: { ime: true, prezime: true } } },
    });

    for (const r of sGostom) {
      imenaGostiju.set(r.id, {
        ime: r.gost?.ime ?? "",
        prezime: r.gost?.prezime ?? "",
      });
    }
  }

  const dashboardSlike = dashboardSlikeRaw.map((s) => ({
    id: s.id,
    url: s.url,
    objektNaziv: s.objekt?.naziv ?? "",
    sortOrder: s.sortOrder,
  }));

  const jedinice = jediniceRaw.map((j) => {
    // Dedup vanjske blokade koje već imaju Shadow Rezervaciju za istu jedinicu —
    // inače UI prikazuje isti termin dvaput (gola 0€ blokada iz iCal sync-a +
    // obogaćena rezervacija iz Excel commit-a).
    const shadowedBlokadaIds = new Set(
      j.rezervacije.map((r) => r.blokadaId).filter((id): id is string => !!id),
    );

    return {
      id: j.id,
      naziv: j.naziv,
      objektNaziv: j.objekt.naziv,
      osnovniKapacitet: j.osnovniKapacitet,
      dodatniKapacitet: j.dodatniKapacitet,
      brojSpavacihSoba: j.brojSpavacihSoba,
      brojKupaona: j.brojKupaona,
      slika:
        izborJedinica[K.jedinica(j.id)][0] ??
        slikaJedinice.get(j.id) ??
        [...dashboardSlikeRaw]
          .filter((s) => s.objekt?.naziv === j.objekt.naziv)
          .sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ??
        null,

      cjenici: j.cjenici.map((c) => ({
        id: c.id,
        datumOd: toLocalIso(c.datumOd),
        datumDo: toLocalIso(c.datumDo),
        cijenaNocenja: c.cijenaNocenja,
        minimalniBoravak: c.minimalniBoravak,
      })),

      rezervacije: j.rezervacije.map((r) => {
        const osnovno = {
          status: r.status,
          datumOd: toLocalIso(r.datumOd),
          datumDo: toLocalIso(r.datumDo),
        };
        const ime = imenaGostiju.get(r.id);
        return ime
          ? { ...osnovno, gostIme: ime.ime, gostPrezime: ime.prezime }
          : osnovno;
      }),

      // Javno: samo datumi. Razlog/naslov/izvor (mogu sadržavati ime) samo za admina.
      blokade: [
        ...j.blokade.map((b) =>
          adminSesija
            ? {
                id: b.id,
                datumOd: toLocalIso(b.datumOd),
                datumDo: toLocalIso(b.datumDo),
                razlog: b.razlog,
                izvor: b.izvor,
              }
            : { datumOd: toLocalIso(b.datumOd), datumDo: toLocalIso(b.datumDo) },
        ),
        ...j.blokadeVanjskogKalendara
          .filter((b) => !shadowedBlokadaIds.has(b.id))
          .map((b) =>
            adminSesija
              ? {
                  id: b.id,
                  datumOd: toLocalIso(b.datumOd),
                  datumDo: toLocalIso(b.datumDo),
                  razlog: b.naslov || "Booking.com",
                  izvor: b.izvor || "BOOKING",
                }
              : { datumOd: toLocalIso(b.datumOd), datumDo: toLocalIso(b.datumDo) },
          ),
      ],
    };
  });

  return (
    <>
    <RezervacijaHero />
    <CalendarClient
      days={days}
      monthLabel={monthLabel}
      prevMonth={prevMonth}
      nextMonth={nextMonth}
      jedinice={jedinice}
      dashboardSlike={dashboardSlike}
    />
    </>
  );
}