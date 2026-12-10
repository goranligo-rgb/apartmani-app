"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  CONSENT_OTVORI,
  CONSENT_PROMIJENJEN,
  procitajPristanak,
  spremiPristanak,
} from "@/lib/consent";

function pretplata(cb: () => void) {
  window.addEventListener(CONSENT_PROMIJENJEN, cb);
  return () => window.removeEventListener(CONSENT_PROMIJENJEN, cb);
}

// Traka na dnu (bez modala). Prikazuje se dok nema spremljenog pristanka ili
// kad se klikne "Postavke kolačića". "Prihvati sve" i "Odbaci sve" su
// jednako istaknuti; "Prilagodi" otvara kategorije u istoj traci.
// Cookie se čita samo u useEffectu → SSR/SSG HTML je isti za sve posjetitelje.
export default function CookieBanner() {
  const t = useTranslations("Kolacici");
  // Server/SSG snapshot = "ima pristanak" → traka se ne renderira u HTML-u.
  const imaPristanak = useSyncExternalStore(
    pretplata,
    () => procitajPristanak() !== null,
    () => true,
  );
  const [otvorenoRucno, setOtvorenoRucno] = useState(false);
  const [prilagodi, setPrilagodi] = useState(false);
  const [analitika, setAnalitika] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    function otvori() {
      const p = procitajPristanak();
      setAnalitika(p?.analitika ?? false);
      setMarketing(p?.marketing ?? false);
      setPrilagodi(!!p);
      setOtvorenoRucno(true);
    }

    window.addEventListener(CONSENT_OTVORI, otvori);
    return () => window.removeEventListener(CONSENT_OTVORI, otvori);
  }, []);

  if (imaPristanak && !otvorenoRucno) return null;

  function spremi(odabir: { analitika: boolean; marketing: boolean }) {
    spremiPristanak(odabir);
    setOtvorenoRucno(false);
    setPrilagodi(false);
  }

  const gumb =
    "min-w-[9rem] cursor-pointer border px-5 py-3 text-sm font-bold transition";

  return (
    <section
      role="region"
      aria-label={t("postavkeKolacica")}
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/15 bg-[#071e24]/97 text-white shadow-[0_-12px_35px_rgba(0,0,0,0.25)] backdrop-blur"
      style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}
    >
      <div className="mx-auto max-w-7xl px-4 py-4 md:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="text-sm leading-relaxed text-white/90 md:max-w-3xl">
            {t("tekst")}{" "}
            <Link href="/kolacici" className="font-bold text-[#d6b36a] underline">
              {t("viseInfo")}
            </Link>
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => spremi({ analitika: false, marketing: false })}
              className={`${gumb} border-[#caa870] bg-[#c79a57] text-white hover:brightness-95`}
            >
              {t("odbaciSve")}
            </button>
            <button
              type="button"
              onClick={() => spremi({ analitika: true, marketing: true })}
              className={`${gumb} border-[#caa870] bg-[#c79a57] text-white hover:brightness-95`}
            >
              {t("prihvatiSve")}
            </button>
            <button
              type="button"
              aria-expanded={prilagodi}
              onClick={() => setPrilagodi((v) => !v)}
              className={`${gumb} border-white/40 bg-transparent text-white hover:bg-white/10`}
            >
              {t("prilagodi")}
            </button>
          </div>
        </div>

        {prilagodi && (
          <div className="mt-4 grid gap-3 border-t border-white/15 pt-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-start">
            <Kategorija
              naslov={t("nuzni")}
              opis={t("nuzniOpis")}
              ukljuceno
              zakljucano
              oznakaZakljucano={t("uvijekUkljuceno")}
            />
            <Kategorija
              naslov={t("analitika")}
              opis={t("analitikaOpis")}
              ukljuceno={analitika}
              onChange={setAnalitika}
            />
            <Kategorija
              naslov={t("marketing")}
              opis={t("marketingOpis")}
              ukljuceno={marketing}
              onChange={setMarketing}
            />
            <button
              type="button"
              onClick={() => spremi({ analitika, marketing })}
              className={`${gumb} self-center border-white/40 bg-white/10 text-white hover:bg-white/20`}
            >
              {t("spremiOdabir")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function Kategorija({
  naslov,
  opis,
  ukljuceno,
  zakljucano,
  oznakaZakljucano,
  onChange,
}: {
  naslov: string;
  opis: string;
  ukljuceno: boolean;
  zakljucano?: boolean;
  oznakaZakljucano?: string;
  onChange?: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input
        type="checkbox"
        checked={ukljuceno}
        disabled={zakljucano}
        onChange={(e) => onChange?.(e.target.checked)}
        className="mt-1 h-4 w-4 accent-[#c79a57]"
      />
      <span>
        <span className="font-bold">
          {naslov}
          {zakljucano && oznakaZakljucano ? (
            <span className="ml-2 text-xs font-normal text-white/60">
              ({oznakaZakljucano})
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-white/70">{opis}</span>
      </span>
    </label>
  );
}
