"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  IZVOR_LABEL,
  STATUS_LABEL,
  STATUS_RED,
  type IzvorGrupa,
  type ListaRed,
  type ObjektOpcija,
  type PrikazStatus,
} from "./lista-tipovi";

const PO_STRANICI = 50;

type SortKljuc =
  | "gost"
  | "objekt"
  | "dolazak"
  | "ukupno"
  | "placeno"
  | "ostatak"
  | "status";

type Brzo = "dolasci" | "odlasci" | "ostatak" | "booking" | "buduce";

// ---------- datumi kao "YYYY-MM-DD" stringovi (bez problema s vremenskom zonom)

function dodajDane(kljuc: string, n: number): string {
  const d = new Date(`${kljuc}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function zadnjiDanMjeseca(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

function hrDatum(kljuc: string): string {
  const [y, m, d] = kljuc.split("-");
  return `${Number(d)}.${Number(m)}.${y}.`;
}

function hrDatumKratko(kljuc: string): string {
  const [, m, d] = kljuc.split("-");
  return `${Number(d)}.${Number(m)}.`;
}

// "YYYY-MM-DD" → Excel serijski broj dana (1 = 1.1.1900, epoha 30.12.1899).
function excelDatum(kljuc: string): number {
  const [y, m, d] = kljuc.split("-").map(Number);
  return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;
}

function mjesecNaziv(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const s = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("hr-HR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function novac(v: number): string {
  return `${v.toLocaleString("hr-HR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

// ---------- boje statusa: plaćeno zeleno, ostatak narančasto, otkazano sivo

const STATUS_KLASA: Record<PrikazStatus, string> = {
  PLACENO: "border-emerald-300 bg-emerald-50 text-emerald-800",
  ZAVRSENO: "border-emerald-200 bg-white text-emerald-700",
  OTPISANO: "border-slate-300 bg-slate-50 text-slate-700",
  CEKA_OSTATAK: "border-orange-300 bg-orange-50 text-orange-800",
  CEKA_AKONTACIJU: "border-orange-400 bg-orange-100 text-orange-900",
  CEKA_POTVRDU: "border-amber-300 bg-amber-50 text-amber-800",
  BOOKING_BLOKADA: "border-indigo-300 bg-indigo-50 text-indigo-800",
  OTKAZANO: "border-gray-300 bg-gray-100 text-gray-500",
};

function StatusBedz({ s }: { s: PrikazStatus }) {
  return (
    <span
      className={`inline-block whitespace-nowrap border px-1.5 py-0.5 text-[11px] font-black ${STATUS_KLASA[s]}`}
    >
      {STATUS_LABEL[s]}
    </span>
  );
}

function OstatakCelija({ r }: { r: ListaRed }) {
  if (r.blokada || r.status === "OTKAZANO") {
    return <span className="text-gray-400">–</span>;
  }
  return (
    <>
      <span className={r.ostatak > 0 ? "text-orange-700" : "text-[#8a8175]"}>
        {novac(r.ostatak)}
      </span>
      {r.otpisano > 0 ? (
        <div className="text-[10px] font-bold text-slate-500">
          otpisano {novac(r.otpisano)}
        </div>
      ) : null}
      {r.preplaceno > 0 ? (
        <div className="text-[10px] font-bold text-sky-700">
          preplaćeno {novac(r.preplaceno)}
        </div>
      ) : null}
    </>
  );
}

// ---------- filtriranje

type Filtri = {
  q: string;
  objekt: string;
  jedinica: string;
  od: string;
  do: string;
  status: string; // "" = aktivne (bez otkazanih), "sve", ili PrikazStatus
  izvor: string;
  placanje: string; // "" | "placeno" | "ostatak" | "preplaceno"
  brzo: string;
  sort: string;
  dir: string;
  str: number;
};

function citajFiltre(sp: URLSearchParams): Filtri {
  return {
    q: sp.get("q") || "",
    objekt: sp.get("objekt") || "",
    jedinica: sp.get("jedinica") || "",
    od: sp.get("od") || "",
    do: sp.get("do") || "",
    status: sp.get("status") || "",
    izvor: sp.get("izvor") || "",
    placanje: sp.get("placanje") || "",
    brzo: sp.get("brzo") || "",
    sort: sp.get("sort") || "",
    dir: sp.get("dir") === "desc" ? "desc" : "asc",
    str: Math.max(1, Number(sp.get("str")) || 1),
  };
}

function uUrl(f: Filtri): string {
  const q = new URLSearchParams();
  if (f.q.trim()) q.set("q", f.q.trim());
  if (f.objekt) q.set("objekt", f.objekt);
  if (f.jedinica) q.set("jedinica", f.jedinica);
  if (f.od) q.set("od", f.od);
  if (f.do) q.set("do", f.do);
  if (f.status) q.set("status", f.status);
  if (f.izvor) q.set("izvor", f.izvor);
  if (f.placanje) q.set("placanje", f.placanje);
  if (f.brzo) q.set("brzo", f.brzo);
  if (f.sort) {
    q.set("sort", f.sort);
    q.set("dir", f.dir);
  }
  if (f.str > 1) q.set("str", String(f.str));
  const s = q.toString();
  return s ? `?${s}` : window.location.pathname;
}

function prolaziBrzo(r: ListaRed, brzo: string, danas: string): boolean {
  const sutra = dodajDane(danas, 1);
  const aktivna = r.status !== "OTKAZANO";
  switch (brzo as Brzo) {
    case "dolasci":
      return aktivna && (r.od === danas || r.od === sutra);
    case "odlasci":
      return aktivna && r.do === danas;
    case "ostatak":
      return aktivna && r.ostatak > 0;
    case "booking":
      return r.izvor === "BOOKING";
    case "buduce":
      return aktivna && r.od >= danas;
    default:
      return true;
  }
}

function usporedi(a: ListaRed, b: ListaRed, sort: string, danas: string): number {
  switch (sort as SortKljuc) {
    case "gost":
      return (a.gost || "~").localeCompare(b.gost || "~", "hr-HR");
    case "objekt":
      return `${a.objekt} ${a.jedinica}`.localeCompare(
        `${b.objekt} ${b.jedinica}`,
        "hr-HR",
        { numeric: true },
      );
    case "dolazak":
      return a.od.localeCompare(b.od);
    case "ukupno":
      return a.ukupno - b.ukupno;
    case "placeno":
      return a.placeno - b.placeno;
    case "ostatak":
      return a.ostatak - b.ostatak;
    case "status":
      return STATUS_RED.indexOf(a.status) - STATUS_RED.indexOf(b.status);
    default: {
      // Zadano: tekuće i nadolazeće prve (najbliži dolazak gore), pa prošle
      // (najnovija prva) — na prvoj stranici je ono što je danas bitno.
      const aProslo = a.do < danas;
      const bProslo = b.do < danas;
      if (aProslo !== bProslo) return aProslo ? 1 : -1;
      return aProslo ? b.od.localeCompare(a.od) : a.od.localeCompare(b.od);
    }
  }
}

// ---------- komponenta

export default function RezervacijeLista({
  redovi,
  objekti,
  danas,
}: {
  redovi: ListaRed[];
  objekti: ObjektOpcija[];
  danas: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [f, setF] = useState<Filtri>(() =>
    citajFiltre(new URLSearchParams(searchParams.toString())),
  );

  // Natrag/naprijed u pregledniku → preuzmi filtre iz URL-a.
  useEffect(() => {
    const onPop = () =>
      setF(citajFiltre(new URLSearchParams(window.location.search)));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Svaka promjena filtra vraća na 1. stranicu i upisuje stanje u URL.
  function postavi(promjena: Partial<Filtri>) {
    setF((stari) => {
      const novi = { ...stari, ...promjena };
      if (promjena.str === undefined) novi.str = 1;
      window.history.replaceState(null, "", uUrl(novi));
      return novi;
    });
  }

  const objekt = objekti.find((o) => o.id === f.objekt);

  // ---- mjeseci: iz podataka + od tekućeg mjeseca do kraja sljedeće godine
  const mjeseci = useMemo(() => {
    const set = new Set<string>();
    for (const r of redovi) set.add(r.od.slice(0, 7));
    const [gy, gm] = danas.split("-").map(Number);
    for (let i = 0; i <= 12 + (12 - gm); i++) {
      const d = new Date(Date.UTC(gy, gm - 1 + i, 1));
      set.add(d.toISOString().slice(0, 7));
    }
    return [...set].sort();
  }, [redovi, danas]);

  const odabraniMjesec =
    f.od && f.do && f.od.endsWith("-01") && f.do === zadnjiDanMjeseca(f.od.slice(0, 7))
      ? f.od.slice(0, 7)
      : "";

  // ---- brzi periodi
  const sezonaGod = Number(danas.slice(0, 4)) + (Number(danas.slice(5, 7)) >= 11 ? 1 : 0);
  const danUTjednu = (new Date(`${danas}T00:00:00Z`).getUTCDay() + 6) % 7; // pon = 0
  const periodi: { naziv: string; od: string; do: string }[] = [
    { naziv: "Ovaj tjedan", od: dodajDane(danas, -danUTjednu), do: dodajDane(danas, 6 - danUTjednu) },
    { naziv: "Ovaj mjesec", od: `${danas.slice(0, 7)}-01`, do: zadnjiDanMjeseca(danas.slice(0, 7)) },
    { naziv: "Sljedećih 30 dana", od: danas, do: dodajDane(danas, 30) },
    { naziv: `Sezona ${sezonaGod}`, od: `${sezonaGod}-04-01`, do: `${sezonaGod}-10-31` },
    { naziv: "Sve", od: "", do: "" },
  ];

  // ---- filtriranje (sve osim brzog chipa), pa chip
  const bezChipa = useMemo(() => {
    const upit = f.q.trim().toLocaleLowerCase("hr-HR");
    const upitZnamenke = upit.replace(/\D/g, "");
    return redovi.filter((r) => {
      if (upit) {
        // Telefon: "091 234 5678" nađe i "+385912345678" (usporedba samo znamenki).
        const pogodak =
          r.trazi.includes(upit) ||
          (upitZnamenke.length >= 4 && r.trazi.includes(upitZnamenke));
        if (!pogodak) return false;
      }
      if (f.objekt && r.objektId !== f.objekt) return false;
      if (f.jedinica && r.jedinicaId !== f.jedinica) return false;
      // Period: boravak koji ima barem jednu noć u periodu.
      if (f.od && r.do <= f.od) return false;
      if (f.do && r.od > f.do) return false;
      if (f.status === "") {
        if (r.status === "OTKAZANO") return false;
      } else if (f.status !== "sve" && r.status !== f.status) {
        return false;
      }
      if (f.izvor && r.izvor !== f.izvor) return false;
      if (f.placanje) {
        if (r.blokada || r.status === "OTKAZANO") return false;
        if (f.placanje === "placeno" && r.ostatak > 0) return false;
        if (f.placanje === "ostatak" && r.ostatak <= 0) return false;
        if (f.placanje === "preplaceno" && r.preplaceno <= 0) return false;
      }
      return true;
    });
  }, [redovi, f.q, f.objekt, f.jedinica, f.od, f.do, f.status, f.izvor, f.placanje]);

  const chipovi: { kljuc: Brzo; naziv: string }[] = [
    { kljuc: "dolasci", naziv: "Dolasci danas/sutra" },
    { kljuc: "odlasci", naziv: "Odlasci danas" },
    { kljuc: "ostatak", naziv: "Neplaćeni ostatak" },
    { kljuc: "booking", naziv: "Booking" },
    { kljuc: "buduce", naziv: "Buduće" },
  ];

  const filtrirane = useMemo(() => {
    const lista = f.brzo ? bezChipa.filter((r) => prolaziBrzo(r, f.brzo, danas)) : bezChipa;
    const smjer = f.dir === "desc" ? -1 : 1;
    return [...lista].sort((a, b) =>
      f.sort ? usporedi(a, b, f.sort, danas) * smjer || a.od.localeCompare(b.od) : usporedi(a, b, "", danas),
    );
  }, [bezChipa, f.brzo, f.sort, f.dir, danas]);

  // ---- zbrojevi (otkazane se broje, ali ne ulaze u iznose)
  const zbroj = useMemo(() => {
    let noci = 0, ukupno = 0, placeno = 0, ostatak = 0, otkazanih = 0;
    for (const r of filtrirane) {
      if (r.status === "OTKAZANO") {
        otkazanih++;
        continue;
      }
      noci += r.noci;
      ukupno += r.ukupno;
      placeno += r.placeno;
      ostatak += r.ostatak;
    }
    return { broj: filtrirane.length, noci, ukupno, placeno, ostatak, otkazanih };
  }, [filtrirane]);

  const brojStranica = Math.max(1, Math.ceil(filtrirane.length / PO_STRANICI));
  const stranica = Math.min(f.str, brojStranica);
  const naStranici = filtrirane.slice(
    (stranica - 1) * PO_STRANICI,
    stranica * PO_STRANICI,
  );

  const imaFiltara = !!(
    f.q || f.objekt || f.jedinica || f.od || f.do || f.status || f.izvor || f.placanje || f.brzo || f.sort
  );

  function idiNaStranicu(n: number) {
    postavi({ str: n });
    window.scrollTo({ top: 0 });
  }

  function klikSort(k: SortKljuc) {
    if (f.sort === k) postavi({ dir: f.dir === "asc" ? "desc" : "asc" });
    else postavi({ sort: k, dir: k === "ukupno" || k === "ostatak" || k === "placeno" ? "desc" : "asc" });
  }

  async function izvozExcel() {
    const XLSX = await import("xlsx");
    const podaci = filtrirane.map((r) => ({
      Gost: r.gost || (r.blokada ? "Booking" : ""),
      Telefon: r.telefon || "",
      Email: r.email || "",
      Objekt: r.objekt,
      Jedinica: r.jedinica,
      // Pravi Excel datumi (serijski broj, bez pomaka vremenske zone).
      Dolazak: excelDatum(r.od),
      Odlazak: excelDatum(r.do),
      Noći: r.noci,
      Osobe: r.osobe ?? "",
      Izvor: IZVOR_LABEL[r.izvor],
      Status: STATUS_LABEL[r.status],
      Ukupno: r.ukupno,
      Plaćeno: r.blokada ? "" : r.placeno,
      Ostatak: r.blokada || r.status === "OTKAZANO" ? "" : r.ostatak,
      Otpisano: r.otpisano || "",
      Računi: r.racuni.join(", "),
      "Broj rezervacije": r.id,
    }));
    const ws = XLSX.utils.json_to_sheet(podaci);
    // Stupci Dolazak (F) i Odlazak (G): prikaz kao datum.
    for (let i = 2; i <= podaci.length + 1; i++) {
      for (const col of ["F", "G"]) {
        const cell = ws[`${col}${i}`];
        if (cell) cell.z = "d\\.m\\.yyyy";
      }
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rezervacije");
    XLSX.writeFile(wb, `rezervacije-${danas}.xlsx`);
  }

  const sel =
    "h-9 w-full min-w-0 border border-[#e2d8c8] bg-white px-2 text-sm font-bold sm:w-auto text-[#2e2923] focus:border-[#c79a57] focus:outline-none";
  const gumbMali = (aktivan: boolean) =>
    `h-7 border px-2.5 text-xs font-black transition ${
      aktivan
        ? "border-[#c79a57] bg-[#fff6e2] text-[#2e2923]"
        : "border-[#e2d8c8] bg-white text-[#6f665a] hover:bg-[#f8f3ea]"
    }`;

  function th(k: SortKljuc | null, naziv: string, extra = "") {
    return (
      <th
        className={`sticky top-0 z-10 border-b border-[#d8c8aa] bg-[#f8f3ea] px-2 py-2 text-[11px] font-black uppercase tracking-[0.08em] text-[#7a5a22] ${extra}`}
      >
        {k ? (
          <button
            type="button"
            onClick={() => klikSort(k)}
            className="cursor-pointer uppercase hover:text-[#2e2923]"
          >
            {naziv}
            {f.sort === k ? (f.dir === "asc" ? " ▲" : " ▼") : ""}
          </button>
        ) : (
          naziv
        )}
      </th>
    );
  }

  return (
    <div>
      {/* ---------- pretraga + filtri */}
      <div className="border border-white/80 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.06)]">
        <input
          type="search"
          value={f.q}
          onChange={(e) => postavi({ q: e.target.value })}
          placeholder="Traži: ime, prezime, email, telefon, broj rezervacije, broj računa…"
          className="h-10 w-full border border-[#e2d8c8] bg-[#fcfaf6] px-3 text-sm focus:border-[#c79a57] focus:bg-white focus:outline-none"
        />

        <div className="mt-2 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
          <select
            aria-label="Objekt"
            className={sel}
            value={f.objekt}
            onChange={(e) => postavi({ objekt: e.target.value, jedinica: "" })}
          >
            <option value="">Svi objekti</option>
            {objekti.map((o) => (
              <option key={o.id} value={o.id}>
                {o.naziv}
              </option>
            ))}
          </select>

          <select
            aria-label="Jedinica"
            className={sel}
            value={f.jedinica}
            disabled={!objekt}
            onChange={(e) => postavi({ jedinica: e.target.value })}
          >
            <option value="">{objekt ? "Sve jedinice" : "Jedinica (odaberi objekt)"}</option>
            {objekt?.jedinice.map((j) => (
              <option key={j.id} value={j.id}>
                {j.naziv}
              </option>
            ))}
          </select>

          <select
            aria-label="Mjesec"
            className={sel}
            value={odabraniMjesec}
            onChange={(e) => {
              const m = e.target.value;
              postavi(m ? { od: `${m}-01`, do: zadnjiDanMjeseca(m) } : { od: "", do: "" });
            }}
          >
            <option value="">Svi mjeseci</option>
            {mjeseci.map((m) => (
              <option key={m} value={m}>
                {mjesecNaziv(m)}
              </option>
            ))}
          </select>

          <select
            aria-label="Status"
            className={sel}
            value={f.status}
            onChange={(e) => postavi({ status: e.target.value })}
          >
            <option value="">Aktivne (bez otkazanih)</option>
            {STATUS_RED.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
            <option value="sve">Sve (i otkazane)</option>
          </select>

          <select
            aria-label="Izvor"
            className={sel}
            value={f.izvor}
            onChange={(e) => postavi({ izvor: e.target.value })}
          >
            <option value="">Svi izvori</option>
            {(Object.keys(IZVOR_LABEL) as IzvorGrupa[]).map((k) => (
              <option key={k} value={k}>
                {IZVOR_LABEL[k]}
              </option>
            ))}
          </select>

          <select
            aria-label="Plaćanje"
            className={sel}
            value={f.placanje}
            onChange={(e) => postavi({ placanje: e.target.value })}
          >
            <option value="">Plaćanje: sve</option>
            <option value="placeno">Sve plaćeno</option>
            <option value="ostatak">Ima ostatak</option>
            <option value="preplaceno">Preplaćeno</option>
          </select>

          {imaFiltara ? (
            <button
              type="button"
              onClick={() =>
                postavi({
                  q: "", objekt: "", jedinica: "", od: "", do: "", status: "",
                  izvor: "", placanje: "", brzo: "", sort: "", dir: "asc",
                })
              }
              className="h-9 px-2 text-sm font-black text-[#9b6b12] underline-offset-2 hover:underline"
            >
              Poništi filtre
            </button>
          ) : null}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-[#8a8175]">Period:</span>
          <input
            type="date"
            aria-label="Od datuma"
            value={f.od}
            onChange={(e) => postavi({ od: e.target.value })}
            className="h-7 border border-[#e2d8c8] px-1.5 text-xs"
          />
          <span className="text-xs text-[#8a8175]">–</span>
          <input
            type="date"
            aria-label="Do datuma"
            value={f.do}
            onChange={(e) => postavi({ do: e.target.value })}
            className="h-7 border border-[#e2d8c8] px-1.5 text-xs"
          />
          {periodi.map((p) => (
            <button
              key={p.naziv}
              type="button"
              onClick={() => postavi({ od: p.od, do: p.do })}
              className={gumbMali(f.od === p.od && f.do === p.do)}
            >
              {p.naziv}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- brzi chipovi + izvoz */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {chipovi.map((c) => {
          const broj = bezChipa.filter((r) => prolaziBrzo(r, c.kljuc, danas)).length;
          const aktivan = f.brzo === c.kljuc;
          return (
            <button
              key={c.kljuc}
              type="button"
              onClick={() => postavi({ brzo: aktivan ? "" : c.kljuc })}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black transition ${
                aktivan
                  ? "border-[#2e2923] bg-[#2e2923] text-white"
                  : "border-[#d8c8aa] bg-white text-[#2e2923] hover:bg-[#fff6e2]"
              }`}
            >
              {c.naziv}
              <span
                className={`rounded-full px-1.5 text-[11px] ${
                  aktivan ? "bg-white/20" : broj > 0 ? "bg-[#fff6e2] text-[#7a5a22]" : "bg-gray-100 text-gray-400"
                }`}
              >
                {broj}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={izvozExcel}
          disabled={filtrirane.length === 0}
          className="ml-auto border border-emerald-600 bg-white px-3 py-1 text-xs font-black text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
        >
          ⬇ Izvoz u Excel ({filtrirane.length})
        </button>
      </div>

      {/* ---------- tablica (desktop) */}
      <div className="mt-2 hidden border border-white/80 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.06)] lg:block">
        <table className="w-full table-fixed border-separate border-spacing-0 text-left text-[13px]">
          <colgroup>
            <col className="w-[21%]" />
            <col className="w-[13%]" />
            <col className="w-[15%]" />
            <col className="w-[7%]" />
            <col className="w-[11%]" />
            <col className="w-[8.5%]" />
            <col className="w-[8.5%]" />
            <col className="w-[9.5%]" />
            <col className="w-[6.5%]" />
          </colgroup>
          <thead>
            <tr>
              {th("gost", "Gost")}
              {th("objekt", "Objekt / jedinica")}
              {th("dolazak", "Dolazak – odlazak")}
              {th(null, "Izvor")}
              {th("status", "Status")}
              {th("ukupno", "Ukupno", "text-right")}
              {th("placeno", "Plaćeno", "text-right")}
              {th("ostatak", "Ostatak", "text-right")}
              {th(null, "", "text-right")}
            </tr>
          </thead>
          <tbody>
            {naStranici.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-6 text-center text-[#6f665a]">
                  Nema rezervacija za odabrane filtre.
                </td>
              </tr>
            ) : (
              naStranici.map((r) => {
                const otk = r.status === "OTKAZANO";
                const td = "border-b border-[#f0e8dc] px-2 py-1.5 align-top";
                return (
                  <tr
                    key={r.id}
                    onClick={() => r.href && router.push(r.href)}
                    className={`${r.href ? "cursor-pointer" : ""} hover:bg-[#fff9ee] ${
                      otk ? "text-gray-400" : ""
                    } ${r.od <= danas && r.do > danas && !otk ? "bg-[#fbf7ef]" : ""}`}
                  >
                    <td className={td}>
                      <div className={`truncate font-black ${otk ? "line-through" : ""} ${r.gost ? "" : "italic text-[#9b8a6f]"}`}>
                        {r.gost || (r.blokada ? "Booking gost" : "Gost")}
                      </div>
                      <div className="truncate text-[11px] text-[#8a8175]">
                        {[r.telefon, r.email].filter(Boolean).join(" · ") || "–"}
                      </div>
                    </td>
                    <td className={td}>
                      <div className="truncate font-bold">{r.objekt}</div>
                      <div className="truncate text-[11px] text-[#8a8175]">{r.jedinica}</div>
                    </td>
                    <td className={td}>
                      <div className="whitespace-nowrap font-bold">
                        {hrDatumKratko(r.od)} – {hrDatum(r.do)}
                      </div>
                      <div className="text-[11px] text-[#8a8175]">
                        {r.noci} {r.noci === 1 ? "noć" : "noći"}
                        {r.osobe ? ` · ${r.osobe} os.` : ""}
                      </div>
                    </td>
                    <td className={`${td} text-xs font-bold`}>{IZVOR_LABEL[r.izvor]}</td>
                    <td className={td}>
                      <StatusBedz s={r.status} />
                    </td>
                    <td className={`${td} text-right font-bold tabular-nums`}>{novac(r.ukupno)}</td>
                    <td className={`${td} text-right tabular-nums ${otk ? "" : "text-emerald-700"}`}>
                      {r.blokada ? <span className="text-gray-400">–</span> : novac(r.placeno)}
                    </td>
                    <td className={`${td} text-right font-black tabular-nums`}>
                      <OstatakCelija r={r} />
                    </td>
                    <td className={`${td} text-right`}>
                      {r.href ? (
                        <Link
                          href={r.href}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-block border border-[#caa870] bg-[#fff6e2] px-2 py-0.5 text-[11px] font-black text-[#7a5a22] hover:bg-[#f8f3ea]"
                        >
                          Otvori
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ---------- kartice (mobitel / tablet) */}
      <div className="mt-2 space-y-2 lg:hidden">
        {naStranici.length === 0 ? (
          <div className="border border-white/80 bg-white p-6 text-center text-sm text-[#6f665a]">
            Nema rezervacija za odabrane filtre.
          </div>
        ) : (
          naStranici.map((r) => {
            const otk = r.status === "OTKAZANO";
            const sadrzaj = (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className={`truncate font-black ${otk ? "line-through" : ""}`}>
                      {r.gost || (r.blokada ? "Booking gost" : "Gost")}
                    </div>
                    <div className="truncate text-xs text-[#8a8175]">
                      {r.objekt} · {r.jedinica}
                    </div>
                  </div>
                  <StatusBedz s={r.status} />
                </div>
                <div className="mt-1.5 flex items-end justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#2e2923]">
                      {hrDatumKratko(r.od)} – {hrDatum(r.do)}
                    </div>
                    <div className="text-[#8a8175]">
                      {r.noci} {r.noci === 1 ? "noć" : "noći"}
                      {r.osobe ? ` · ${r.osobe} os.` : ""} · {IZVOR_LABEL[r.izvor]}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-bold">{novac(r.ukupno)}</div>
                    {!r.blokada && !otk ? (
                      <div className="font-black">
                        {r.ostatak > 0 ? (
                          <span className="text-orange-700">ostatak {novac(r.ostatak)}</span>
                        ) : r.otpisano > 0 ? (
                          <span className="text-slate-500">otpisano {novac(r.otpisano)}</span>
                        ) : (
                          <span className="text-emerald-700">plaćeno</span>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              </>
            );
            const cls = `block border border-white/80 bg-white p-3 shadow-sm ${otk ? "opacity-60" : ""}`;
            return r.href ? (
              <Link key={r.id} href={r.href} className={`${cls} active:bg-[#fff9ee]`}>
                {sadrzaj}
              </Link>
            ) : (
              <div key={r.id} className={cls}>
                {sadrzaj}
              </div>
            );
          })
        )}
      </div>

      {/* ---------- zbrojevi + straničenje */}
      <div className="mt-2 border border-[#d8c8aa] bg-[#f8f3ea] px-3 py-2 text-sm">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>
            <b>{zbroj.broj}</b> rezervacija
            {zbroj.otkazanih > 0 ? (
              <span className="text-xs text-[#8a8175]"> ({zbroj.otkazanih} otkazanih nije u iznosima)</span>
            ) : null}
          </span>
          <span><b>{zbroj.noci}</b> noći</span>
          <span>Ukupno <b className="tabular-nums">{novac(zbroj.ukupno)}</b></span>
          <span>Plaćeno <b className="tabular-nums text-emerald-700">{novac(zbroj.placeno)}</b></span>
          <span>Ostatak <b className="tabular-nums text-orange-700">{novac(zbroj.ostatak)}</b></span>
        </div>
      </div>

      {brojStranica > 1 ? (
        <div className="mt-2 flex items-center justify-center gap-2 text-sm">
          <button
            type="button"
            disabled={stranica <= 1}
            onClick={() => idiNaStranicu(stranica - 1)}
            className={gumbMali(false) + " disabled:opacity-40"}
          >
            ← Prethodna
          </button>
          <span className="text-xs font-bold text-[#6f665a]">
            Stranica {stranica} / {brojStranica} · {(stranica - 1) * PO_STRANICI + 1}–
            {Math.min(stranica * PO_STRANICI, filtrirane.length)} od {filtrirane.length}
          </span>
          <button
            type="button"
            disabled={stranica >= brojStranica}
            onClick={() => idiNaStranicu(stranica + 1)}
            className={gumbMali(false) + " disabled:opacity-40"}
          >
            Sljedeća →
          </button>
        </div>
      ) : null}
    </div>
  );
}
