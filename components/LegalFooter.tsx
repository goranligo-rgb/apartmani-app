"use client";

import { useLocale, useTranslations } from "next-intl";
import { VINARIJA_URL, tekstZa } from "@/config/vino-dozivljaji";
import { Link } from "@/i18n/navigation";
import { otvoriPostavkeKolacica } from "@/lib/consent";

// Pravne poveznice na dnu svih /[locale] stranica (renderira ih
// app/[locale]/layout.tsx). Admin, /placanje i /jedinice ih nemaju.
export default function LegalFooter() {
  const t = useTranslations("Kolacici");
  const locale = useLocale();

  return (
    <nav
      aria-label={t("pravilaPrivatnosti")}
      className="border-t border-white/10 bg-[#071e24] px-6 py-4 text-center text-sm text-white/80"
      style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}
    >
      <p className="font-bold tracking-[0.12em] text-white">Malinska Stay</p>
      <p className="mb-3 mt-1 text-xs text-white/70">
        {tekstZa(locale).obitelj.footer} ·{" "}
        <a
          href={VINARIJA_URL ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#d6b36a] underline-offset-4 hover:underline"
        >
          Vinarija Kostanjevec
        </a>
      </p>
      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        <li>
          <Link href="/dozivljaji" className="hover:text-white hover:underline">
            {tekstZa(locale).nav}
          </Link>
        </li>
        <li>
          <Link href="/privatnost" className="hover:text-white hover:underline">
            {t("pravilaPrivatnosti")}
          </Link>
        </li>
        <li>
          <Link href="/kolacici" className="hover:text-white hover:underline">
            {t("kolacici")}
          </Link>
        </li>
        <li>
          <button
            type="button"
            onClick={otvoriPostavkeKolacica}
            className="cursor-pointer hover:text-white hover:underline"
          >
            {t("postavkeKolacica")}
          </button>
        </li>
      </ul>
    </nav>
  );
}
