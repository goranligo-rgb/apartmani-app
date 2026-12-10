import Image from "next/image";
import { K, naslovnaSlika } from "@/lib/naslovne-slike";
import { optimizabilnaSlika } from "@/lib/slike-url";
import { getLocale } from "next-intl/server";
import SiteHeader from "@/components/SiteHeader";
import { HERO_REZERVACIJE } from "@/config/slike-stranica";
import { kalendarTekst } from "@/config/kalendar-tekst";
import { fontSerif } from "@/lib/font-serif";

// Vrh stranica rezervacije: header + nizak hero (~40 % ekrana) s jednom
// fotografijom (config/slike-stranica.ts) i serifnim naslovom.
// Visina = fiksni header (204 / 224 px) + 40vh vidljive fotografije.
export default async function RezervacijaHero({ naslov }: { naslov?: string }) {
  const tk = kalendarTekst(await getLocale());
  const izbor = await naslovnaSlika(K.rezervacijeHero);
  const src = izbor ?? HERO_REZERVACIJE.src;
  return (
    <>
      <SiteHeader />
      <section className="relative h-[calc(40vh+204px)] min-h-[440px] overflow-hidden bg-[#0b252b] md:h-[calc(40vh+224px)] md:min-h-[500px]">
        <Image
          src={src}
          unoptimized={!optimizabilnaSlika(src)}
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: izbor ? "50% 50%" : HERO_REZERVACIJE.pozicija }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b252b]/30 via-[#0b252b]/10 to-[#0b252b]/75" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-6 pb-8 text-white md:px-8 md:pb-12">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#e2c58c]">{tk.eyebrow}</p>
          <h1 className={`${fontSerif.className} mt-2 text-5xl leading-none md:text-7xl`}>
            {naslov ?? tk.heroNaslov}
          </h1>
        </div>
      </section>
    </>
  );
}
