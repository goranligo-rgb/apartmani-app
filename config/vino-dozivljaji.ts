import type { Locale } from "@/i18n/routing";

// ── Koncept "Od vinograda do mora" ───────────────────────────────────────────
// SAV sadržaj na jednom mjestu: fotografije, vina, URL vinarije i tekstovi
// u svih 8 jezika. Sve označeno TODO čeka vlasnika.
// Vrijednost null = još nije zadano: u produkciji se taj dio NE prikazuje,
// lokalno (npm run dev) piše crveni "TODO".

const SB = "https://ecusaamenaodaimcmrda.supabase.co/storage/v1/object/public/slike/uploads/";

// URL vinarije Kostanjevec (gumb na /dozivljaji, otvara se u novom tabu).
export const VINARIJA_URL: string | null = "https://vinarija-kostanjevec.hr";

export const FOTO = {
  // TODO: prava fotografija vinograda (privremeno: terasa Marty s pogledom na more).
  vinograd: SB + "1778607011523-hvwskykqew-IMG_4374.jpg",
  // Čaša uz bazen (House Art), 3024×4032.
  casa: SB + "1778604501090-7kdkf4p0bn3-IMG_0103.jpeg",
  // Doživljaji
  vino: SB + "1778604501090-7kdkf4p0bn3-IMG_0103.jpeg", // TODO: vinarija / podrum
  more: SB + "1778242735061-n80z4f2s6f-hero2.jpg", // plaža iz zraka
  brod: SB + "1778242757169-poonq1ixy0b-hero3.jpg", // TODO: brod (privremeno marina iz zraka)
  setnica: "/images/hero4.webp", // šetnica uz more
} as const;

export type ObjektVino = "eva" | "marty" | "house-art";

// TODO: nazivi vina (null = još nije odabrano).
export const VINA: Record<ObjektVino, { naziv: string | null }> = {
  "house-art": { naziv: null }, // rosé
  marty: { naziv: null }, // bijelo
  eva: { naziv: null }, // crno
};

// Doživljaji redom (numerirani blokovi 01, 02 …). todo=true → tekst je privremen.
export const DOZIVLJAJI = [
  { id: "vino", foto: FOTO.vino, todo: true, vinarija: true },
  { id: "more", foto: FOTO.more, todo: true, vinarija: false },
  { id: "brod", foto: FOTO.brod, todo: true, vinarija: false },
  { id: "setnica", foto: FOTO.setnica, todo: true, vinarija: false },
] as const;

export type DozivljajId = (typeof DOZIVLJAJI)[number]["id"];

type Tekst = {
  nav: string;
  odCijena: (cijena: number) => string;
  sekcija: { eyebrow: string; naslov: string; tekst: string; gumb: string }; // tekst: TODO
  naStolu: {
    naslov: string;
    preporuka: Record<ObjektVino, string>;
    dobrodoslicaApartman: string;
    dobrodoslicaKuca: string;
  };
  dozivljaji: {
    naslov: string;
    uvod: string; // TODO
    metaOpis: string;
    gumbVinarija: string;
    blokovi: Record<DozivljajId, { naslov: string; tekst: string }>; // tekstovi: TODO
  };
};

export const TEKST: Record<Locale, Tekst> = {
  hr: {
    nav: "Doživljaji",
    odCijena: (c) => `od ${c} € / noć`,
    sekcija: {
      eyebrow: "Vino · more · dom",
      naslov: "Od vinograda do mora",
      tekst: "Naša obitelj njeguje vinograd i vina Kostanjevec. Isti ljudi koji vas dočekuju u apartmanu biraju i vino na vašem stolu — da okus Krka ponesete sa sobom kući.",
      gumb: "Upoznajte naše vino",
    },
    naStolu: {
      naslov: "Na vašem stolu",
      preporuka: { "house-art": "Rosé uz bazen", marty: "Bijelo vino uz zalazak sunca", eva: "Crno vino uz večeru u vrtu" },
      dobrodoslicaApartman: "U apartmanu vas čeka boca dobrodošlice.",
      dobrodoslicaKuca: "U kući vas čeka boca dobrodošlice.",
    },
    dozivljaji: {
      naslov: "Doživljaji",
      uvod: "Malinska nije samo smještaj. Ovo su naše preporuke za dane između plaže i večere.",
      metaOpis: "Vino Kostanjevec, more i plaže, izlet brodom i šetnica uz more u Malinskoj na otoku Krku.",
      gumbVinarija: "Posjetite vinariju",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Obiteljska vina iz našeg vinograda — kušajte ih uz bazen, na terasi ili uz večeru u vrtu." },
        more: { naslov: "More i plaže", tekst: "Šljunčane uvale i plaže s borovom hladovinom udaljene su nekoliko minuta od vaših vrata." },
        brod: { naslov: "Izlet brodom", tekst: "Cjelodnevni izlet do skrivenih uvala i susjednih otoka, uz kupanje i ručak na brodu." },
        setnica: { naslov: "Šetnica uz more", tekst: "Staza uz obalu vodi od luke do okolnih uvala — idealna za jutarnju šetnju ili trčanje." },
      },
    },
  },
  en: {
    nav: "Experiences",
    odCijena: (c) => `from €${c} / night`,
    sekcija: {
      eyebrow: "Wine · sea · home",
      naslov: "From vineyard to sea",
      tekst: "Our family tends the vineyard and makes the Kostanjevec wines. The same people who welcome you to your apartment choose the wine on your table — so you can take a taste of Krk home with you.",
      gumb: "Discover our wine",
    },
    naStolu: {
      naslov: "On your table",
      preporuka: { "house-art": "Rosé by the pool", marty: "White wine at sunset", eva: "Red wine with dinner in the garden" },
      dobrodoslicaApartman: "A welcome bottle awaits you in your apartment.",
      dobrodoslicaKuca: "A welcome bottle awaits you in the house.",
    },
    dozivljaji: {
      naslov: "Experiences",
      uvod: "Malinska is more than a place to stay. Here are our tips for the days between the beach and dinner.",
      metaOpis: "Kostanjevec wine, sea and beaches, boat trips and the seaside promenade in Malinska on the island of Krk.",
      gumbVinarija: "Visit the winery",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Family wines from our own vineyard — enjoy them by the pool, on the terrace or with dinner in the garden." },
        more: { naslov: "Sea and beaches", tekst: "Pebble coves and beaches shaded by pines are just a few minutes from your door." },
        brod: { naslov: "Boat trip", tekst: "A full-day trip to hidden coves and neighbouring islands, with swimming and lunch on board." },
        setnica: { naslov: "Seaside promenade", tekst: "The coastal path leads from the harbour to the nearby coves — perfect for a morning walk or run." },
      },
    },
  },
  de: {
    nav: "Erlebnisse",
    odCijena: (c) => `ab ${c} € / Nacht`,
    sekcija: {
      eyebrow: "Wein · Meer · Zuhause",
      naslov: "Vom Weinberg ans Meer",
      tekst: "Unsere Familie pflegt den Weinberg und keltert die Kostanjevec-Weine. Dieselben Menschen, die Sie im Apartment empfangen, wählen auch den Wein auf Ihrem Tisch — damit Sie den Geschmack von Krk mit nach Hause nehmen.",
      gumb: "Entdecken Sie unseren Wein",
    },
    naStolu: {
      naslov: "Auf Ihrem Tisch",
      preporuka: { "house-art": "Rosé am Pool", marty: "Weißwein zum Sonnenuntergang", eva: "Rotwein zum Abendessen im Garten" },
      dobrodoslicaApartman: "In Ihrem Apartment erwartet Sie eine Willkommensflasche.",
      dobrodoslicaKuca: "Im Haus erwartet Sie eine Willkommensflasche.",
    },
    dozivljaji: {
      naslov: "Erlebnisse",
      uvod: "Malinska ist mehr als eine Unterkunft. Hier unsere Tipps für die Tage zwischen Strand und Abendessen.",
      metaOpis: "Kostanjevec-Wein, Meer und Strände, Bootsausflüge und die Uferpromenade in Malinska auf der Insel Krk.",
      gumbVinarija: "Weingut besuchen",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Familienweine aus unserem eigenen Weinberg — genießen Sie sie am Pool, auf der Terrasse oder zum Abendessen im Garten." },
        more: { naslov: "Meer und Strände", tekst: "Kiesbuchten und Strände im Schatten der Pinien liegen nur wenige Minuten von Ihrer Tür entfernt." },
        brod: { naslov: "Bootsausflug", tekst: "Ein Tagesausflug zu versteckten Buchten und Nachbarinseln, mit Baden und Mittagessen an Bord." },
        setnica: { naslov: "Uferpromenade", tekst: "Der Küstenweg führt vom Hafen zu den nahen Buchten — ideal für einen Morgenspaziergang oder Lauf." },
      },
    },
  },
  it: {
    nav: "Esperienze",
    odCijena: (c) => `da ${c} € / notte`,
    sekcija: {
      eyebrow: "Vino · mare · casa",
      naslov: "Dalla vigna al mare",
      tekst: "La nostra famiglia coltiva la vigna e produce i vini Kostanjevec. Le stesse persone che vi accolgono nell'appartamento scelgono il vino sulla vostra tavola — per portare a casa il sapore di Krk.",
      gumb: "Scoprite il nostro vino",
    },
    naStolu: {
      naslov: "Sulla vostra tavola",
      preporuka: { "house-art": "Rosé a bordo piscina", marty: "Vino bianco al tramonto", eva: "Vino rosso a cena in giardino" },
      dobrodoslicaApartman: "Nel vostro appartamento vi aspetta una bottiglia di benvenuto.",
      dobrodoslicaKuca: "In casa vi aspetta una bottiglia di benvenuto.",
    },
    dozivljaji: {
      naslov: "Esperienze",
      uvod: "Malinska non è solo un alloggio. Ecco i nostri consigli per le giornate tra la spiaggia e la cena.",
      metaOpis: "Vino Kostanjevec, mare e spiagge, gite in barca e la passeggiata sul mare a Malinska, sull'isola di Krk.",
      gumbVinarija: "Visitate la cantina",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Vini di famiglia dalla nostra vigna — da gustare a bordo piscina, in terrazza o a cena in giardino." },
        more: { naslov: "Mare e spiagge", tekst: "Calette di ciottoli e spiagge all'ombra dei pini sono a pochi minuti dalla vostra porta." },
        brod: { naslov: "Gita in barca", tekst: "Una gita di un giorno verso calette nascoste e isole vicine, con bagno e pranzo a bordo." },
        setnica: { naslov: "Passeggiata sul mare", tekst: "Il sentiero costiero porta dal porto alle calette vicine — ideale per una passeggiata o una corsa al mattino." },
      },
    },
  },
  hu: {
    nav: "Élmények",
    odCijena: (c) => `${c} €-tól / éj`,
    sekcija: {
      eyebrow: "Bor · tenger · otthon",
      naslov: "A szőlőtől a tengerig",
      tekst: "Családunk gondozza a szőlőt és készíti a Kostanjevec borokat. Ugyanazok, akik az apartmanban fogadják, választják ki az asztalára kerülő bort is — hogy Krk ízét hazavihesse.",
      gumb: "Ismerje meg borunkat",
    },
    naStolu: {
      naslov: "Az Ön asztalán",
      preporuka: { "house-art": "Rosé a medence mellett", marty: "Fehérbor naplementekor", eva: "Vörösbor vacsorához a kertben" },
      dobrodoslicaApartman: "Az apartmanban üdvözlő palack várja Önöket.",
      dobrodoslicaKuca: "A házban üdvözlő palack várja Önöket.",
    },
    dozivljaji: {
      naslov: "Élmények",
      uvod: "Malinska több mint szállás. Íme ajánlataink a strand és a vacsora közötti napokra.",
      metaOpis: "Kostanjevec bor, tenger és strandok, hajókirándulás és tengerparti sétány Malinskában, Krk szigetén.",
      gumbVinarija: "Látogasson el a pincészetbe",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Családi borok saját szőlőnkből — kóstolja meg őket a medence mellett, a teraszon vagy vacsorához a kertben." },
        more: { naslov: "Tenger és strandok", tekst: "A kavicsos öblök és a fenyők árnyékolta strandok néhány percre vannak az ajtótól." },
        brod: { naslov: "Hajókirándulás", tekst: "Egész napos kirándulás rejtett öblökhöz és a szomszédos szigetekre, fürdéssel és ebéddel a fedélzeten." },
        setnica: { naslov: "Tengerparti sétány", tekst: "A parti ösvény a kikötőtől a közeli öblökig vezet — ideális reggeli sétához vagy futáshoz." },
      },
    },
  },
  pl: {
    nav: "Atrakcje",
    odCijena: (c) => `od ${c} € / noc`,
    sekcija: {
      eyebrow: "Wino · morze · dom",
      naslov: "Od winnicy do morza",
      tekst: "Nasza rodzina uprawia winnicę i robi wina Kostanjevec. Ci sami ludzie, którzy witają Was w apartamencie, wybierają też wino na Wasz stół — żebyście zabrali smak Krku ze sobą do domu.",
      gumb: "Poznaj nasze wino",
    },
    naStolu: {
      naslov: "Na Waszym stole",
      preporuka: { "house-art": "Rosé przy basenie", marty: "Białe wino o zachodzie słońca", eva: "Czerwone wino do kolacji w ogrodzie" },
      dobrodoslicaApartman: "W apartamencie czeka na Was butelka powitalna.",
      dobrodoslicaKuca: "W domu czeka na Was butelka powitalna.",
    },
    dozivljaji: {
      naslov: "Atrakcje",
      uvod: "Malinska to coś więcej niż nocleg. Oto nasze propozycje na dni między plażą a kolacją.",
      metaOpis: "Wino Kostanjevec, morze i plaże, rejsy statkiem i promenada nad morzem w Malinskiej na wyspie Krk.",
      gumbVinarija: "Odwiedź winnicę",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Rodzinne wina z naszej winnicy — spróbujcie ich przy basenie, na tarasie lub do kolacji w ogrodzie." },
        more: { naslov: "Morze i plaże", tekst: "Kamieniste zatoczki i plaże w cieniu sosen są kilka minut od Waszych drzwi." },
        brod: { naslov: "Rejs statkiem", tekst: "Całodniowa wycieczka do ukrytych zatoczek i sąsiednich wysp, z kąpielą i obiadem na pokładzie." },
        setnica: { naslov: "Promenada nad morzem", tekst: "Ścieżka wzdłuż wybrzeża prowadzi z portu do pobliskich zatoczek — idealna na poranny spacer lub bieg." },
      },
    },
  },
  cs: {
    nav: "Zážitky",
    odCijena: (c) => `od ${c} € / noc`,
    sekcija: {
      eyebrow: "Víno · moře · domov",
      naslov: "Od vinice k moři",
      tekst: "Naše rodina pečuje o vinici a vyrábí vína Kostanjevec. Titíž lidé, kteří vás vítají v apartmánu, vybírají i víno na váš stůl — abyste si chuť Krku odvezli domů.",
      gumb: "Poznejte naše víno",
    },
    naStolu: {
      naslov: "Na vašem stole",
      preporuka: { "house-art": "Rosé u bazénu", marty: "Bílé víno při západu slunce", eva: "Červené víno k večeři na zahradě" },
      dobrodoslicaApartman: "V apartmánu na vás čeká uvítací láhev.",
      dobrodoslicaKuca: "V domě na vás čeká uvítací láhev.",
    },
    dozivljaji: {
      naslov: "Zážitky",
      uvod: "Malinska není jen ubytování. Tady jsou naše tipy na dny mezi pláží a večeří.",
      metaOpis: "Víno Kostanjevec, moře a pláže, výlety lodí a promenáda u moře v Malinske na ostrově Krk.",
      gumbVinarija: "Navštivte vinařství",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Rodinná vína z naší vinice — ochutnejte je u bazénu, na terase nebo k večeři na zahradě." },
        more: { naslov: "Moře a pláže", tekst: "Oblázkové zátoky a pláže ve stínu borovic jsou jen pár minut od vašich dveří." },
        brod: { naslov: "Výlet lodí", tekst: "Celodenní výlet ke skrytým zátokám a sousedním ostrovům, s koupáním a obědem na palubě." },
        setnica: { naslov: "Promenáda u moře", tekst: "Pobřežní stezka vede z přístavu k okolním zátokám — ideální na ranní procházku nebo běh." },
      },
    },
  },
  sk: {
    nav: "Zážitky",
    odCijena: (c) => `od ${c} € / noc`,
    sekcija: {
      eyebrow: "Víno · more · domov",
      naslov: "Od vinice k moru",
      tekst: "Naša rodina sa stará o vinicu a vyrába vína Kostanjevec. Tí istí ľudia, ktorí vás vítajú v apartmáne, vyberajú aj víno na váš stôl — aby ste si chuť Krku odniesli domov.",
      gumb: "Spoznajte naše víno",
    },
    naStolu: {
      naslov: "Na vašom stole",
      preporuka: { "house-art": "Rosé pri bazéne", marty: "Biele víno pri západe slnka", eva: "Červené víno k večeri v záhrade" },
      dobrodoslicaApartman: "V apartmáne na vás čaká uvítacia fľaša.",
      dobrodoslicaKuca: "V dome na vás čaká uvítacia fľaša.",
    },
    dozivljaji: {
      naslov: "Zážitky",
      uvod: "Malinska nie je len ubytovanie. Tu sú naše tipy na dni medzi plážou a večerou.",
      metaOpis: "Víno Kostanjevec, more a pláže, výlety loďou a promenáda pri mori v Malinske na ostrove Krk.",
      gumbVinarija: "Navštívte vinárstvo",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Rodinné vína z našej vinice — ochutnajte ich pri bazéne, na terase alebo k večeri v záhrade." },
        more: { naslov: "More a pláže", tekst: "Kamienkové zátoky a pláže v tieni borovíc sú len pár minút od vašich dverí." },
        brod: { naslov: "Výlet loďou", tekst: "Celodenný výlet k skrytým zátokám a susedným ostrovom, s kúpaním a obedom na palube." },
        setnica: { naslov: "Promenáda pri mori", tekst: "Pobrežný chodník vedie z prístavu k okolitým zátokám — ideálny na rannú prechádzku alebo beh." },
      },
    },
  },
};

export function tekstZa(locale: string): Tekst {
  return TEKST[(locale in TEKST ? locale : "hr") as Locale];
}

// TODO oznake vidi samo lokalni razvoj.
export const PRIKAZI_TODO = process.env.NODE_ENV !== "production";
