"use client";

import { useCallback, useState } from "react";
import { useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { pretragaTekst } from "@/config/pretraga-tekst";
import DatumPicker from "@/components/DatumPicker";

// Kutija za pretragu termina: dolazak, odlazak, odrasli, djeca, objekt.
// Šalje na /rezervacije/pretraga (dinamička stranica). Datumi se biraju u
// DatumPicker (dostupnost s /api/dostupnost, učitava se tek na klijentu),
// pa stranice koje je uključuju ostaju statične.

export type PretragaVrijednosti = {
  od?: string;
  do?: string;
  odrasli?: number;
  djeca?: number;
  objekt?: string;
};

const OBJEKTI = [
  { slug: "eva", naziv: "Apartments Eva" },
  { slug: "marty", naziv: "Luxury Apartments Marty" },
  { slug: "house-art", naziv: "House Art" },
] as const;


export default function PretragaTermina({
  pocetno = {},
  izgled = "kutija",
}: {
  pocetno?: PretragaVrijednosti;
  izgled?: "kutija" | "traka";
}) {
  const locale = useLocale();
  const t = pretragaTekst(locale);
  const router = useRouter();

  const [od, setOd] = useState(pocetno.od ?? "");
  const [doDatum, setDo] = useState(pocetno.do ?? "");
  const [odrasli, setOdrasli] = useState(pocetno.odrasli ?? 2);
  const [djeca, setDjeca] = useState(pocetno.djeca ?? 0);
  const [objekt, setObjekt] = useState(pocetno.objekt ?? "");
  const [greska, setGreska] = useState("");
  const [picker, setPicker] = useState<"" | "od" | "do">("");
  const zatvoriPicker = useCallback(() => setPicker(""), []);
  const fmt = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  function posalji(e: React.FormEvent) {
    e.preventDefault();
    if (!od || !doDatum) return setGreska(t.neispravanUpit);
    if (doDatum <= od) return setGreska(t.greskaDatumi);
    const q = new URLSearchParams({ od, do: doDatum, odrasli: String(odrasli), djeca: String(djeca) });
    if (objekt) q.set("objekt", objekt);
    router.push(`/rezervacije/pretraga?${q.toString()}`);
  }

  const traka = izgled === "traka";
  const polje =
    "w-full border border-[#d9cfbf] bg-[#f8f3ea] px-3 py-3 text-base font-bold text-[#2e2923] outline-none focus:border-[#c79a57]";
  const oznaka = "mb-1.5 block text-xs font-bold uppercase tracking-[0.14em] text-[#7a6a55]";

  return (
    <div className={traka ? "w-full" : "w-full max-w-[440px]"}>
      <p className="bg-[#c79a57] px-5 py-2.5 text-center text-sm font-bold text-white">
        {t.naslovKutije}
      </p>

      <form
        onSubmit={posalji}
        className={`grid gap-4 bg-white p-5 text-left shadow-2xl md:p-6 ${
          traka ? "sm:grid-cols-2 lg:grid-cols-[1fr_1fr_110px_110px_1.2fr_auto] lg:items-end" : "sm:grid-cols-2"
        }`}
      >
        <div className="block">
          <span className={oznaka}>{t.dolazak}</span>
          <button type="button" onClick={() => setPicker("od")} className={`${polje} text-left ${od ? "" : "text-[#a0927d]"}`}>
            {od ? fmt(od) : "—"}
          </button>
        </div>

        <div className="block">
          <span className={oznaka}>{t.odlazak}</span>
          <button
            type="button"
            onClick={() => setPicker(od ? "do" : "od")}
            className={`${polje} text-left ${doDatum ? "" : "text-[#a0927d]"}`}
          >
            {doDatum ? fmt(doDatum) : "—"}
          </button>
        </div>

        <label className="block">
          <span className={oznaka}>{t.odrasli}</span>
          <select value={odrasli} onChange={(e) => setOdrasli(Number(e.target.value))} className={`${polje} cursor-pointer`}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={oznaka}>
            {t.djeca} <span className="normal-case tracking-normal text-[#a0927d]">({t.djecaPomoc})</span>
          </span>
          <select value={djeca} onChange={(e) => setDjeca(Number(e.target.value))} className={`${polje} cursor-pointer`}>
            {Array.from({ length: 7 }, (_, i) => i).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        <label className={`block ${traka ? "" : "sm:col-span-2"}`}>
          <span className={oznaka}>{t.objekt}</span>
          <select value={objekt} onChange={(e) => setObjekt(e.target.value)} className={`${polje} cursor-pointer`}>
            <option value="">{t.sviObjekti}</option>
            {OBJEKTI.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.naziv}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className={`border border-[#caa870] bg-[#c79a57] px-6 py-3.5 font-bold text-white transition hover:brightness-95 ${
            traka ? "sm:col-span-2 lg:col-span-1" : "sm:col-span-2"
          }`}
        >
          {t.provjeri}
        </button>

        {greska && (
          <p role="alert" className={`text-sm font-bold text-[#a33a2a] ${traka ? "sm:col-span-2 lg:col-span-6" : "sm:col-span-2"}`}>
            {greska}
          </p>
        )}

        <DatumPicker
          otvoren={!!picker}
          objekt={objekt}
          od={od}
          doDatum={doDatum}
          odlazakNaredan={picker === "do"}
          locale={locale}
          onZatvori={zatvoriPicker}
          onOdabir={(a, b) => {
            setOd(a);
            setDo(b);
            setGreska("");
            setPicker("");
          }}
        />

        {!traka && (
          <Link
            href={objekt ? `/kalendar?objekt=${objekt}` : "/kalendar"}
            className="text-center text-sm font-bold text-[#9b6b12] underline-offset-4 hover:underline sm:col-span-2"
          >
            {t.kalendarLink} →
          </Link>
        )}
      </form>
    </div>
  );
}
