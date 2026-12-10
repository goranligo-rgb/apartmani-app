// Fotografije na javnim stranicama: ovdje se mijenjaju one koje nisu iz baze.
//
// POPIS (gdje je koja fotografija):
//  - Vrh stranica rezervacije (kalendar, pretraga, rezervacije/nova, pregled):
//      HERO_REZERVACIJE ispod.
//  - Početna, hero slideshow: fotografije iz baze s oznakom "prikaži na
//      početnoj" (admin → slike); ako ih nema, public/images/hero1–4.webp.
//  - Stranice objekata, hero: fotografije objekta s oznakom "prikaži na
//      dashboardu" (admin → slike); galerija = sve aktivne slike objekta.
//  - Kalendar, fotografija jedinice i sličice na karticama: prva aktivna
//      slika jedinice po redoslijedu u adminu; ako je nema, prva "dashboard"
//      slika objekta.
//  - Pretraga, kartice: slike jedinice, pa slike objekta (lib/pretraga.ts).
//  - Od vinograda do mora, Na vašem stolu, Doživljaji: config/vino-dozivljaji.ts (FOTO).
//  - Dijeljenje na društvenim mrežama (og:image): public/images/hero1–3.jpg
//      (app/[locale]/layout.tsx, lib/objekti.ts).

const SB = "https://ecusaamenaodaimcmrda.supabase.co/storage/v1/object/public/slike/uploads/";

// Malinska iz zraka (luka i marina), 4300×2865 — najoštrija od kandidata;
// luka u sumrak (5184×3456) je pri punoj veličini mutna i zrnata.
export const HERO_REZERVACIJE = {
  src: SB + "1778242757169-poonq1ixy0b-hero3.jpg",
  // Dio slike koji ostaje vidljiv u niskom heroju (CSS object-position).
  pozicija: "50% 62%",
};
