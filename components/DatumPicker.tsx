"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { kalendarTekst } from "@/config/kalendar-tekst";
import { pretragaTekst } from "@/config/pretraga-tekst";
import { fontSerif } from "@/lib/font-serif";
import type { DostupnostDani } from "@/lib/dostupnost-dani";

// Date picker za pretragu: jedan picker za dolazak i odlazak, u stilu
// kalendara (krugovi, krem/zlatna). Stanje dana dolazi s /api/dostupnost
// (iste provjere kao pretraga). Desktop: dva mjeseca u prozoru preko
// stranice; mobitel: preko cijelog ekrana, jedan mjesec, strelice i swipe.

const DAN = 86_400_000;
const cache = new Map<string, Promise<DostupnostDani>>();

function ucitaj(objekt: string) {
  if (!cache.has(objekt)) {
    const p = fetch(`/api/dostupnost${objekt ? `?objekt=${objekt}` : ""}`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<DostupnostDani>;
      })
      .catch((e) => {
        cache.delete(objekt);
        throw e;
      });
    cache.set(objekt, p);
  }
  return cache.get(objekt)!;
}

const uDatum = (iso: string) => new Date(`${iso}T12:00:00Z`);
const uIso = (d: Date) => d.toISOString().slice(0, 10);
const plus = (iso: string, n: number) => uIso(new Date(uDatum(iso).getTime() + n * DAN));
const mjesec = (iso: string) => iso.slice(0, 7);
function plusMjesec(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1, 12));
  return uIso(d).slice(0, 7);
}

export default function DatumPicker({
  otvoren,
  objekt,
  od,
  doDatum,
  odlazakNaredan,
  locale,
  onZatvori,
  onOdabir,
}: {
  otvoren: boolean;
  objekt: string;
  od: string;
  doDatum: string;
  odlazakNaredan: boolean; // otvoreno klikom na "Odlazak" uz već odabran dolazak
  locale: string;
  onZatvori: () => void;
  onOdabir: (od: string, doDatum: string) => void;
}) {
  const tk = kalendarTekst(locale);
  const tp = pretragaTekst(locale);
  const [podaci, setPodaci] = useState<{ objekt: string; d: DostupnostDani } | null>(null);
  const [greska, setGreska] = useState(false);
  const [dolazak, setDolazak] = useState<string | null>(null);
  const [mjesecPrikaz, setMjesecPrikaz] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const dodir = useRef<number | null>(null);

  // Učitaj dostupnost za odabrani objekt.
  useEffect(() => {
    if (!otvoren) return;
    let ziv = true;
    ucitaj(objekt)
      .then((d) => ziv && (setPodaci({ objekt, d }), setGreska(false)))
      .catch(() => ziv && setGreska(true));
    return () => {
      ziv = false;
    };
  }, [otvoren, objekt]);

  // Pri otvaranju: ako je kliknut "Odlazak" uz odabran dolazak, nastavi od odlaska.
  const [otvorenPrije, setOtvorenPrije] = useState(false);
  if (otvoren !== otvorenPrije) {
    setOtvorenPrije(otvoren);
    if (otvoren) {
      setDolazak(odlazakNaredan && od ? od : null);
      setMjesecPrikaz(od ? mjesec(od) : null);
      setHover(null);
    }
  }

  // Zaključaj pomicanje stranice dok je picker otvoren.
  useEffect(() => {
    if (!otvoren) return;
    const prije = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onZatvori();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = prije;
      window.removeEventListener("keydown", esc);
    };
  }, [otvoren, onZatvori]);

  const d = podaci?.objekt === objekt ? podaci.d : null;

  const pomocnici = useMemo(() => {
    if (!d) return null;
    const pocetak = uDatum(d.od).getTime();
    const idx = (iso: string) => Math.round((uDatum(iso).getTime() - pocetak) / DAN);
    const stanje = (iso: string) => {
      const i = idx(iso);
      return i < 0 ? -1 : i >= d.s.length ? 0 : d.s[i];
    };
    const prviSlobodan = d.s.indexOf(2);
    const prviMjesec = mjesec(prviSlobodan >= 0 ? plus(d.od, prviSlobodan) : d.od);
    const zadnjiMjesec = mjesec(plus(d.od, Math.max(d.s.length - 1, 0)));
    return { idx, stanje, prviMjesec, zadnjiMjesec };
  }, [d]);

  if (!otvoren) return null;

  const minNoci = (arr: string) => (d && pomocnici ? d.m[pomocnici.idx(arr)] ?? 1 : 1);

  // Može li `dan` biti odlazak uz dolazak `arr`: sve noći između slobodne,
  // ne prije minimalnog boravka.
  function mozeOdlazak(arr: string, dan: string) {
    if (!pomocnici || dan <= arr) return false;
    const noci = Math.round((uDatum(dan).getTime() - uDatum(arr).getTime()) / DAN);
    if (noci < minNoci(arr)) return false;
    for (let i = 0; i < noci; i++) if (pomocnici.stanje(plus(arr, i)) !== 2) return false;
    return true;
  }

  function klik(dan: string) {
    if (!pomocnici) return;
    if (dolazak && mozeOdlazak(dolazak, dan)) {
      onOdabir(dolazak, dan);
      return;
    }
    if (pomocnici.stanje(dan) === 2) {
      setDolazak(dan);
      setHover(null);
    }
  }

  const prviMjesec = pomocnici?.prviMjesec ?? mjesec(new Date().toISOString());
  const zadnjiMjesec = pomocnici?.zadnjiMjesec ?? prviMjesec;
  const danasMjesec = d ? mjesec(d.od) : prviMjesec;
  const prikaz = mjesecPrikaz ?? prviMjesec;
  const mozeNazad = prikaz > danasMjesec;
  const mozeNaprijed = prikaz < zadnjiMjesec;
  const pomakni = (n: number) => {
    const novi = plusMjesec(prikaz, n);
    if (novi < danasMjesec || novi > zadnjiMjesec) return;
    setMjesecPrikaz(novi);
  };

  const prikazOd = dolazak ?? (odlazakNaredan ? null : od || null);
  const prikazDo = dolazak ? (hover && mozeOdlazak(dolazak, hover) ? hover : null) : odlazakNaredan ? null : doDatum || null;
  const fmt = (iso: string) => uDatum(iso).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const eur = (n: number) => `${Math.round(n)} €`;
  const daniTjedna = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2024, 0, 1 + i, 12)).toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" }),
  );

  function mjesecJsx(ym: string) {
    const [y, m] = ym.split("-").map(Number);
    const prvi = new Date(Date.UTC(y, m - 1, 1, 12));
    const pomak = (prvi.getUTCDay() + 6) % 7;
    const brojDana = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
    const dani = Array.from({ length: brojDana }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`);
    const cijeliIzvan = pomocnici ? dani.every((x) => pomocnici.stanje(x) <= 0) : false;

    return (
      <div key={ym} className="min-w-0 flex-1">
        <h3 className={`${fontSerif.className} text-center text-2xl capitalize text-[#0b252b]`}>
          {prvi.toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" })}
        </h3>
        <p className="h-5 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-[#b0a593]">
          {cijeliIzvan ? tk.izvanSezone : ""}
        </p>
        <div className="mt-2 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-[#b5ab9c]">
          {daniTjedna.map((x) => (
            <span key={x} className="py-1">
              {x}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: pomak }, (_, i) => (
            <span key={`p${i}`} />
          ))}
          {dani.map((dan) => {
            const st = pomocnici ? pomocnici.stanje(dan) : 0;
            const proslo = st === -1;
            const jeOd = prikazOd === dan;
            const jeDo = prikazDo === dan;
            const uRasponu = !!prikazOd && !!prikazDo && dan > prikazOd && dan < prikazDo;
            const kaoOdlazak = !!dolazak && mozeOdlazak(dolazak, dan);
            const prekratko = !!dolazak && dan > dolazak && !kaoOdlazak && Math.round((uDatum(dan).getTime() - uDatum(dolazak).getTime()) / DAN) < minNoci(dolazak);
            // Unutar minimalnog boravka dan nije ni odlazak ni novi dolazak.
            const klikabilan = !proslo && (kaoOdlazak || (st === 2 && !prekratko));
            const cijena = pomocnici && st === 2 ? d!.c[pomocnici.idx(dan)] : null;

            const krug =
              jeOd || jeDo
                ? "bg-[#c79a57] text-white shadow-[0_4px_12px_rgba(199,154,87,0.35)]"
                : uRasponu
                  ? "text-[#6f5226]"
                  : proslo
                    ? "text-[#ddd5c9]"
                    : st === 1 && !kaoOdlazak
                      ? "text-[#c3bab0] line-through decoration-[#c3bab0]"
                      : st === 0 && !kaoOdlazak
                        ? "text-[#cdc5b8]"
                        : prekratko
                          ? "text-[#b9ad98]"
                          : "text-[#0b252b] group-hover:bg-[#c79a57]/12 group-hover:ring-1 group-hover:ring-[#c79a57]";

            return (
              <button
                key={dan}
                type="button"
                disabled={!klikabilan}
                onClick={() => klik(dan)}
                onMouseEnter={() => dolazak && setHover(dan)}
                title={
                  prekratko ? tk.minBoravak(minNoci(dolazak!)) : st === 1 ? tk.zauzeto : st === 0 && !proslo ? tk.izvanSezone : undefined
                }
                className="group relative flex h-[60px] flex-col items-center disabled:cursor-default"
              >
                {prikazOd && prikazDo && (uRasponu || jeOd || jeDo) && (
                  <span
                    aria-hidden
                    className={`absolute top-0 h-11 bg-[#f3e4c8] ${jeOd ? "left-1/2 right-0" : jeDo ? "left-0 right-1/2" : "inset-x-0"}`}
                  />
                )}
                <span className={`relative flex h-11 w-11 items-center justify-center rounded-full text-[15px] font-semibold transition ${krug}`}>
                  {Number(dan.slice(-2))}
                </span>
                <span className="relative h-4 text-[10px] leading-4 text-[#9a9a92]">
                  {cijena && !jeOd && !jeDo ? eur(cijena) : ""}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const uputa = dolazak ? `${tk.odaberiOdlazak} · ${tk.minBoravak(minNoci(dolazak))}` : tk.odaberiDolazak;

  // Portal na <body>: `fixed` ne smije ovisiti o roditelju (animacije heroja).
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-stretch justify-center bg-[#0b252b]/45 md:items-center md:p-6" onClick={onZatvori}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${tk.dolazak} – ${tk.odlazak}`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => (dodir.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (dodir.current === null) return;
          const dx = e.changedTouches[0].clientX - dodir.current;
          dodir.current = null;
          if (Math.abs(dx) > 50) pomakni(dx < 0 ? 1 : -1);
        }}
        className="flex h-full w-full flex-col overflow-y-auto bg-[#faf6ef] text-[#0b252b] md:h-auto md:max-w-[780px] md:rounded-3xl md:shadow-[0_30px_80px_rgba(11,37,43,0.35)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#eadfcd] px-5 py-4 md:px-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9b7a4c]">
              {prikazOd ? fmt(prikazOd) : tk.dolazak} – {prikazDo ? fmt(prikazDo) : tk.odlazak}
            </p>
            <p className={`${fontSerif.className} mt-1 text-2xl`}>{uputa}</p>
          </div>
          <button
            type="button"
            onClick={onZatvori}
            aria-label={tp.zatvori}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl text-[#6b5b45] hover:bg-[#efe5d4]"
          >
            ×
          </button>
        </div>

        <div className="relative flex-1 px-4 pb-4 pt-5 md:px-8">
          {!d ? (
            <p className="py-24 text-center text-sm font-semibold text-[#8a7b65]">{greska ? "—" : "…"}</p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => pomakni(-1)}
                disabled={!mozeNazad}
                aria-label={tk.prethodni}
                className="absolute left-3 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl text-[#6b5b45] shadow-sm ring-1 ring-[#eadfcd] disabled:opacity-30 md:left-6"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => pomakni(1)}
                disabled={!mozeNaprijed}
                aria-label={tk.sljedeci}
                className="absolute right-3 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl text-[#6b5b45] shadow-sm ring-1 ring-[#eadfcd] disabled:opacity-30 md:right-6"
              >
                ›
              </button>
              <div className="flex gap-10" onMouseLeave={() => setHover(null)}>
                {mjesecJsx(prikaz)}
                <div className="hidden min-w-0 flex-1 md:block">{plusMjesec(prikaz, 1) <= zadnjiMjesec && mjesecJsx(plusMjesec(prikaz, 1))}</div>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eadfcd] px-5 py-4 text-xs text-[#5d6a6d] md:px-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ring-1 ring-[#e3d7c3]">12</span>
              {tk.slobodno}
            </span>
            <span className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#c3bab0] line-through">12</span>
              {tk.zauzeto}
            </span>
            <span className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#cdc5b8]">12</span>
              {tk.izvanSezone}
            </span>
          </div>
          {dolazak && (
            <button type="button" onClick={() => setDolazak(null)} className="font-bold text-[#9b6b12] hover:underline">
              {tk.ponisti}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
