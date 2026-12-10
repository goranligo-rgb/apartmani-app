import Image from "next/image";
import { K, naslovnaSlika } from "@/lib/naslovne-slike";
import { optimizabilnaSlika } from "@/lib/slike-url";
import { Link } from "@/i18n/navigation";
import { FOTO, PRIKAZI_TODO, VINARIJA_URL, VINO_POCETNA, prikaziVino, tekstZa } from "@/config/vino-dozivljaji";

// Početna: sekcija "Od vinograda do mora" (sadržaj u config/vino-dozivljaji.ts).
export default async function OdVinogradaDoMora({ locale }: { locale: string }) {
  if (!prikaziVino(VINO_POCETNA)) return null;
  const t = tekstZa(locale).sekcija;
  const izbor = await naslovnaSlika(K.vino);

  return (
    <section className="bg-white">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 md:py-24 lg:grid-cols-2 lg:gap-16">
        <div className="grid grid-cols-5 gap-4">
          <div className="relative col-span-3 aspect-[3/4] overflow-hidden">
            <Image src={izbor ?? FOTO.vinograd} alt={t.naslov} fill sizes="(min-width: 1024px) 360px, 60vw" unoptimized={!optimizabilnaSlika(izbor ?? FOTO.vinograd)} className="object-cover" />
            {PRIKAZI_TODO && !izbor && (
              <span className="absolute left-2 top-2 bg-red-600 px-2 py-0.5 text-xs font-bold text-white">TODO: vinograd</span>
            )}
          </div>
          <div className="relative col-span-2 mt-12 aspect-[3/5] overflow-hidden">
            <Image src={FOTO.casa} alt="" fill sizes="(min-width: 1024px) 240px, 40vw" className="object-cover" />
          </div>
        </div>

        <div>
          {!VINO_POCETNA && (
            <p className="mb-3 inline-block bg-red-600 px-2 py-0.5 text-xs font-bold text-white">VINO_POCETNA = false — u produkciji skriveno</p>
          )}
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.28em] text-[#9b7a4c]">{t.eyebrow}</p>
          <h2 className="text-4xl font-bold text-[#2e2923] md:text-5xl">{t.naslov}</h2>
          <p className="mt-3 text-base font-bold text-[#9b7a4c]">{t.obitelj}</p>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#6f665a]">
            {t.tekst}
          </p>
          <Link
            href="/dozivljaji#vino"
            className="mt-8 inline-block border border-[#caa870] bg-[#c79a57] px-7 py-4 font-bold text-white transition hover:brightness-95"
          >
            {t.gumb}
          </Link>
          <a href={VINARIJA_URL ?? undefined} target="_blank" rel="noopener noreferrer" className="ml-6 mt-8 inline-block font-bold text-[#9b6b12] underline-offset-4 hover:underline">
            Vinarija Kostanjevec ↗
          </a>
        </div>
      </div>
    </section>
  );
}
