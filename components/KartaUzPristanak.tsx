"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import {
  CONSENT_PROMIJENJEN,
  imaPristanak,
  otvoriPostavkeKolacica,
} from "@/lib/consent";

function pretplata(cb: () => void) {
  window.addEventListener(CONSENT_PROMIJENJEN, cb);
  return () => window.removeEventListener(CONSENT_PROMIJENJEN, cb);
}

// Google Maps iframe postavlja Googleove kolačiće → učitava se SAMO uz
// pristanak na Marketing (ms_consent). Bez pristanka: placeholder s linkom
// na Google Maps i gumbom "Učitaj kartu" (učitava kartu samo za ovaj
// pregled, ne mijenja spremljeni pristanak). Server/SSG uvijek renderira
// placeholder (server snapshot = false) → stranica ostaje statična.
export default function KartaUzPristanak({
  embedUrl,
  mapSearchUrl,
  title,
}: {
  embedUrl: string;
  mapSearchUrl: string;
  title: string;
}) {
  const t = useTranslations("Kolacici");
  const marketing = useSyncExternalStore(
    pretplata,
    () => imaPristanak("marketing"),
    () => false,
  );
  const [ucitajJednom, setUcitajJednom] = useState(false);

  if (marketing || ucitajJednom) {
    return (
      <iframe
        src={embedUrl}
        title={title}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="block h-48 w-full md:h-full"
        style={{ border: 0 }}
        allowFullScreen
      />
    );
  }

  return (
    <div className="flex h-48 w-full flex-col items-center justify-center gap-3 bg-[#f4efe6] p-5 text-center text-sm text-[#6f665a] md:h-full md:min-h-[16rem]">
      <p className="max-w-md">{t("kartaBezPristanka")}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => setUcitajJednom(true)}
          className="cursor-pointer bg-[#c79a57] px-4 py-2 font-bold text-white transition hover:brightness-95"
        >
          {t("ucitajKartu")}
        </button>
        <a
          href={mapSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="border border-[#c79a57] bg-white px-4 py-2 font-bold text-[#7a5a22] transition hover:bg-[#fff6e2]"
        >
          {t("otvoriUGoogleMapsu")}
        </a>
      </div>
      <button
        type="button"
        onClick={otvoriPostavkeKolacica}
        className="cursor-pointer text-xs underline hover:text-[#2e2923]"
      >
        {t("postavkeKolacica")}
      </button>
    </div>
  );
}
