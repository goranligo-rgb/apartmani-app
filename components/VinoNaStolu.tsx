import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { BOCA_DOBRODOSLICE, FOTO, PRIKAZI_TODO, VINA, VINARIJA_URL, VINO_OBJEKTI, prikaziVino, tekstZa, type ObjektVino } from "@/config/vino-dozivljaji";

// Stranica objekta: blok "Na vašem stolu" — preporuka vina za taj objekt i
// boca dobrodošlice (sadržaj u config/vino-dozivljaji.ts).
export default function VinoNaStolu({ slug, locale }: { slug: ObjektVino; locale: string }) {
  const t = tekstZa(locale);
  const vino = VINA[slug];
  if (!prikaziVino(VINO_OBJEKTI)) return null;

  return (
    <section className="mt-10 grid overflow-hidden border border-[#e4d6c0] bg-white shadow-[0_12px_35px_rgba(0,0,0,0.08)] md:grid-cols-[260px_1fr]">
      <div className="relative min-h-[220px]">
        <Image src={FOTO.casa} alt="" fill sizes="(min-width: 768px) 260px, 100vw" className="object-cover" />
      </div>
      <div className="p-7 md:p-9">
        {!VINO_OBJEKTI && (
          <p className="mb-3 inline-block bg-red-600 px-2 py-0.5 text-xs font-bold text-white">VINO_OBJEKTI = false — u produkciji skriveno</p>
        )}
        <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9b7b45]">{t.sekcija.eyebrow}</p>
        <h2 className="mt-2 text-3xl font-bold text-[#2e2923]">{t.naStolu.naslov}</h2>
        {vino.naziv ? (
          <p className="mt-4 text-xl font-bold text-[#9b6b12]">
            <a href={VINARIJA_URL ?? undefined} target="_blank" rel="noopener noreferrer" className="hover:underline">
              {vino.naziv}
            </a>{" "}
            <span className="text-base font-normal text-[#7a6f61]">
              ·{" "}
              <a href={VINARIJA_URL ?? undefined} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-[#9b6b12] hover:underline">
                Vinarija Kostanjevec ↗
              </a>
            </span>
          </p>
        ) : (
          PRIKAZI_TODO && <p className="mt-4 text-sm font-bold text-red-600">TODO: naziv vina</p>
        )}
        <p className="mt-1 text-lg text-[#2e2923]">{t.naStolu.preporuka[slug]}</p>
        {BOCA_DOBRODOSLICE && (
          <p className="mt-4 border-l-4 border-[#c79a57] pl-4 text-[#6f665a]">
            {slug === "house-art" ? t.naStolu.dobrodoslicaKuca : t.naStolu.dobrodoslicaApartman}
          </p>
        )}
        <Link href="/dozivljaji#vino" className="mt-6 inline-block font-bold text-[#9b6b12] hover:underline">
          {t.sekcija.gumb} →
        </Link>
      </div>
    </section>
  );
}
