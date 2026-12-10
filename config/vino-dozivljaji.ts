import type { Locale } from "@/i18n/routing";

// ── Koncept "Od vinograda do mora" ───────────────────────────────────────────
// SAV sadržaj na jednom mjestu: fotografije, vina, URL vinarije i tekstovi
// u svih 8 jezika. Sve označeno TODO čeka vlasnika.
// Vrijednost null = još nije zadano: u produkciji se taj dio NE prikazuje,
// lokalno (npm run dev) piše crveni "TODO".

const SB = "https://ecusaamenaodaimcmrda.supabase.co/storage/v1/object/public/slike/uploads/";

// Glavni prekidač za sve o vinu na javnoj stranici: sekcija "Od vinograda do
// mora" (početna), blok "Na vašem stolu" (objekti) i blok 01 na Doživljajima.
// false = u produkciji se ne prikazuje; lokalno se vidi uz oznaku. Uključuje vlasnik.
export const VINO_AKTIVNO = false;

// Najam broda (doživljaj "brod"): prazno = gumb "Pitajte nas" vodi na WhatsApp,
// a ispod su telefon i mail. Upisan URL = gumb vodi na stranicu iznajmljivača.
export const NAJAM_BRODA_URL: string | null = null;

// Kontakt za upite s Doživljaja.
export const KONTAKT = {
  telefon: "+385 98 700 415",
  telefonHref: "tel:+38598700415",
  whatsapp: "https://wa.me/38598700415",
  email: "rezervacije@malinska-stay.hr",
} as const;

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
  brod: SB + "1778242757169-poonq1ixy0b-hero3.jpg", // TODO: brod / najam (privremeno more i Malinska iz zraka)
  setnica: "/images/hero4.webp", // šetnica uz more
} as const;

export type ObjektVino = "eva" | "marty" | "house-art";

// Vino na stolu po objektu (null = još nije odabrano).
export const VINA: Record<ObjektVino, { naziv: string | null }> = {
  "house-art": { naziv: "Brut Natur" },
  marty: { naziv: "Sauvignon Blanc" },
  eva: { naziv: "Cabernet Sauvignon Premium" },
};

// Doživljaji redom (numerirani blokovi 01, 02 …). todo=true → tekst je privremen.
export const DOZIVLJAJI = [
  { id: "vino", foto: FOTO.vino, todo: false, vinarija: true },
  { id: "more", foto: FOTO.more, todo: true, vinarija: false },
  { id: "brod", foto: FOTO.brod, todo: false, vinarija: false },
  { id: "setnica", foto: FOTO.setnica, todo: true, vinarija: false },
] as const;

export type DozivljajId = (typeof DOZIVLJAJI)[number]["id"];

type Tekst = {
  nav: string;
  odCijena: (cijena: number) => string;
  sekcija: { eyebrow: string; naslov: string; tekst: string; gumb: string };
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
    gumbBrod: string; // bez NAJAM_BRODA_URL: WhatsApp
    gumbBrodUrl: string; // s NAJAM_BRODA_URL: stranica iznajmljivača
    blokovi: Record<DozivljajId, { naslov: string; tekst: string }>; // vino gotovo, ostalo TODO
  };
};

export const TEKST: Record<Locale, Tekst> = {
  hr: {
    nav: "Doživljaji",
    odCijena: (c) => `od ${c} € / noć`,
    sekcija: {
      eyebrow: "Vino · more · dom",
      naslov: "Od vinograda do mora",
      tekst: "Naša obitelj ima dva mjesta koja volimo: vinograde na obroncima Kalnika u Podravini i kuće uz more u Malinskoj. U vinogradu radimo moderna, lagana i elegantna vina, a na Krku čuvamo odmor kakav i sami volimo. Zato vas u svakom apartmanu čeka boca našeg vina – da Podravinu upoznate uz pogled na more.",
      gumb: "Upoznajte naša vina",
    },
    naStolu: {
      naslov: "Na vašem stolu",
      preporuka: { "house-art": "Pjenušac uz bazen, za početak ljetne večeri.", marty: "Svježe bijelo uz zalazak sunca na terasi.", eva: "Uz večeru u vrtu." },
      dobrodoslicaApartman: "U apartmanu vas čeka boca dobrodošlice.",
      dobrodoslicaKuca: "U kući vas čeka boca dobrodošlice.",
    },
    dozivljaji: {
      naslov: "Doživljaji",
      uvod: "Malinska nije samo smještaj. Ovo su naše preporuke za dane između plaže i večere.",
      metaOpis: "Vino Kostanjevec, more i plaže, izlet brodom i šetnica uz more u Malinskoj na otoku Krku.",
      gumbVinarija: "Posjetite vinariju",
      gumbBrod: "Pitajte nas",
      gumbBrodUrl: "Posjetite iznajmljivača",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Obiteljska vinarija u uzletu, na granici Podravine i Kalničkog gorja. Graševina, sauvignon, rizling i pjenušci proizvedeni klasičnom metodom – svježa, lagana vina za ljetne večeri uz more. Rado ćemo vam preporučiti vino za vaš boravak." },
        more: { naslov: "More i plaže", tekst: "Šljunčane uvale i plaže s borovom hladovinom udaljene su nekoliko minuta od vaših vrata." },
        brod: { naslov: "Najam broda", tekst: "Otkrijte skrivene uvale Krka s mora. U Malinskoj možete unajmiti gliser ili brodicu, s dozvolom ili bez nje, na pola dana ili cijeli dan. Javite nam se – preporučit ćemo provjerenog iznajmljivača i pomoći oko rezervacije." },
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
      tekst: "Our family has two places we love: the vineyards on the slopes of Kalnik in Podravina and our houses by the sea in Malinska. In the vineyard we make modern, light and elegant wines, and on Krk we look after the kind of holiday we love ourselves. That is why a bottle of our wine awaits you in every apartment – so you can get to know Podravina with a view of the sea.",
      gumb: "Discover our wines",
    },
    naStolu: {
      naslov: "On your table",
      preporuka: { "house-art": "Sparkling wine by the pool, to start a summer evening.", marty: "A fresh white for the sunset on the terrace.", eva: "For dinner in the garden." },
      dobrodoslicaApartman: "A welcome bottle awaits you in your apartment.",
      dobrodoslicaKuca: "A welcome bottle awaits you in the house.",
    },
    dozivljaji: {
      naslov: "Experiences",
      uvod: "Malinska is more than a place to stay. Here are our tips for the days between the beach and dinner.",
      metaOpis: "Kostanjevec wine, sea and beaches, boat trips and the seaside promenade in Malinska on the island of Krk.",
      gumbVinarija: "Visit the winery",
      gumbBrod: "Ask us",
      gumbBrodUrl: "Visit the rental",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "A family winery on the rise, where Podravina meets the Kalnik hills. Graševina, Sauvignon, Riesling and sparkling wines made by the traditional method – fresh, light wines for summer evenings by the sea. We will gladly recommend a wine for your stay." },
        more: { naslov: "Sea and beaches", tekst: "Pebble coves and beaches shaded by pines are just a few minutes from your door." },
        brod: { naslov: "Boat rental", tekst: "Discover Krk's hidden coves from the sea. In Malinska you can rent a speedboat or a small boat, with or without a licence, for half a day or a full day. Get in touch – we will recommend a trusted rental and help with the booking." },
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
      tekst: "Unsere Familie hat zwei Orte, die wir lieben: die Weinberge an den Hängen des Kalnik in der Podravina und unsere Häuser am Meer in Malinska. Im Weinberg machen wir moderne, leichte und elegante Weine, und auf Krk pflegen wir einen Urlaub, wie wir ihn selbst mögen. Deshalb wartet in jedem Apartment eine Flasche unseres Weins auf Sie – damit Sie die Podravina mit Blick aufs Meer kennenlernen.",
      gumb: "Unsere Weine entdecken",
    },
    naStolu: {
      naslov: "Auf Ihrem Tisch",
      preporuka: { "house-art": "Sekt am Pool, zum Auftakt eines Sommerabends.", marty: "Ein frischer Weißer zum Sonnenuntergang auf der Terrasse.", eva: "Zum Abendessen im Garten." },
      dobrodoslicaApartman: "In Ihrem Apartment erwartet Sie eine Willkommensflasche.",
      dobrodoslicaKuca: "Im Haus erwartet Sie eine Willkommensflasche.",
    },
    dozivljaji: {
      naslov: "Erlebnisse",
      uvod: "Malinska ist mehr als eine Unterkunft. Hier unsere Tipps für die Tage zwischen Strand und Abendessen.",
      metaOpis: "Kostanjevec-Wein, Meer und Strände, Bootsausflüge und die Uferpromenade in Malinska auf der Insel Krk.",
      gumbVinarija: "Weingut besuchen",
      gumbBrod: "Fragen Sie uns",
      gumbBrodUrl: "Zum Vermieter",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Ein aufstrebendes Familienweingut an der Grenze zwischen der Podravina und dem Kalnik-Gebirge. Graševina, Sauvignon, Riesling und Schaumweine nach klassischer Methode – frische, leichte Weine für Sommerabende am Meer. Gerne empfehlen wir Ihnen einen Wein für Ihren Aufenthalt." },
        more: { naslov: "Meer und Strände", tekst: "Kiesbuchten und Strände im Schatten der Pinien liegen nur wenige Minuten von Ihrer Tür entfernt." },
        brod: { naslov: "Bootsverleih", tekst: "Entdecken Sie die versteckten Buchten von Krk vom Meer aus. In Malinska können Sie ein Motorboot oder ein kleines Boot mieten, mit oder ohne Bootsführerschein, für einen halben oder ganzen Tag. Melden Sie sich bei uns – wir empfehlen Ihnen einen bewährten Vermieter und helfen bei der Reservierung." },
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
      tekst: "La nostra famiglia ha due luoghi del cuore: i vigneti sulle pendici del Kalnik, in Podravina, e le case sul mare a Malinska. In vigna produciamo vini moderni, leggeri ed eleganti, e a Krk custodiamo la vacanza che piace anche a noi. Per questo in ogni appartamento vi aspetta una bottiglia del nostro vino – per conoscere la Podravina con vista sul mare.",
      gumb: "Scoprite i nostri vini",
    },
    naStolu: {
      naslov: "Sulla vostra tavola",
      preporuka: { "house-art": "Spumante a bordo piscina, per iniziare una sera d'estate.", marty: "Un bianco fresco per il tramonto in terrazza.", eva: "Per la cena in giardino." },
      dobrodoslicaApartman: "Nel vostro appartamento vi aspetta una bottiglia di benvenuto.",
      dobrodoslicaKuca: "In casa vi aspetta una bottiglia di benvenuto.",
    },
    dozivljaji: {
      naslov: "Esperienze",
      uvod: "Malinska non è solo un alloggio. Ecco i nostri consigli per le giornate tra la spiaggia e la cena.",
      metaOpis: "Vino Kostanjevec, mare e spiagge, gite in barca e la passeggiata sul mare a Malinska, sull'isola di Krk.",
      gumbVinarija: "Visitate la cantina",
      gumbBrod: "Chiedeteci",
      gumbBrodUrl: "Vai al noleggio",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Una cantina di famiglia in crescita, al confine tra la Podravina e i monti del Kalnik. Graševina, Sauvignon, Riesling e spumanti metodo classico – vini freschi e leggeri per le sere d'estate al mare. Saremo felici di consigliarvi un vino per il vostro soggiorno." },
        more: { naslov: "Mare e spiagge", tekst: "Calette di ciottoli e spiagge all'ombra dei pini sono a pochi minuti dalla vostra porta." },
        brod: { naslov: "Noleggio barche", tekst: "Scoprite dal mare le calette nascoste di Krk. A Malinska potete noleggiare un motoscafo o una piccola barca, con o senza patente nautica, per mezza giornata o una giornata intera. Scriveteci – vi consiglieremo un noleggio di fiducia e vi aiuteremo con la prenotazione." },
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
      tekst: "Családunknak két kedves helye van: a szőlők a Kalnik lejtőin, Podravinában, és a tengerparti házak Malinskában. A szőlőben modern, könnyű és elegáns borokat készítünk, Krkön pedig olyan pihenést kínálunk, amilyet mi magunk is szeretünk. Ezért minden apartmanban egy üveg borunk várja Önöket – hogy tengerre néző kilátással ismerjék meg Podravinát.",
      gumb: "Ismerje meg borainkat",
    },
    naStolu: {
      naslov: "Az Ön asztalán",
      preporuka: { "house-art": "Pezsgő a medence mellett, a nyári este kezdetére.", marty: "Friss fehérbor a naplementéhez a teraszon.", eva: "A vacsorához a kertben." },
      dobrodoslicaApartman: "Az apartmanban üdvözlő palack várja Önöket.",
      dobrodoslicaKuca: "A házban üdvözlő palack várja Önöket.",
    },
    dozivljaji: {
      naslov: "Élmények",
      uvod: "Malinska több mint szállás. Íme ajánlataink a strand és a vacsora közötti napokra.",
      metaOpis: "Kostanjevec bor, tenger és strandok, hajókirándulás és tengerparti sétány Malinskában, Krk szigetén.",
      gumbVinarija: "Látogasson el a pincészetbe",
      gumbBrod: "Kérdezzen minket",
      gumbBrodUrl: "A bérbeadó oldala",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Feltörekvő családi pincészet Podravina és a Kalnik-hegység határán. Graševina, sauvignon, rizling és hagyományos eljárással készült pezsgők – friss, könnyű borok tengerparti nyári estékre. Szívesen ajánlunk bort az itt-tartózkodásukhoz." },
        more: { naslov: "Tenger és strandok", tekst: "A kavicsos öblök és a fenyők árnyékolta strandok néhány percre vannak az ajtótól." },
        brod: { naslov: "Hajóbérlés", tekst: "Fedezzék fel Krk rejtett öbleit a tenger felől. Malinskában motorcsónakot vagy kisebb hajót bérelhetnek, jogosítvánnyal vagy anélkül, fél vagy egész napra. Keressenek minket – ajánlunk megbízható bérbeadót, és segítünk a foglalásban." },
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
      tekst: "Nasza rodzina ma dwa ukochane miejsca: winnice na zboczach Kalnika w Podrawinie i domy nad morzem w Malinskiej. W winnicy robimy nowoczesne, lekkie i eleganckie wina, a na Krku dbamy o wypoczynek, jaki sami lubimy. Dlatego w każdym apartamencie czeka na Was butelka naszego wina – byście poznali Podrawinę z widokiem na morze.",
      gumb: "Poznaj nasze wina",
    },
    naStolu: {
      naslov: "Na Waszym stole",
      preporuka: { "house-art": "Wino musujące przy basenie, na początek letniego wieczoru.", marty: "Świeże białe do zachodu słońca na tarasie.", eva: "Do kolacji w ogrodzie." },
      dobrodoslicaApartman: "W apartamencie czeka na Was butelka powitalna.",
      dobrodoslicaKuca: "W domu czeka na Was butelka powitalna.",
    },
    dozivljaji: {
      naslov: "Atrakcje",
      uvod: "Malinska to coś więcej niż nocleg. Oto nasze propozycje na dni między plażą a kolacją.",
      metaOpis: "Wino Kostanjevec, morze i plaże, rejsy statkiem i promenada nad morzem w Malinskiej na wyspie Krk.",
      gumbVinarija: "Odwiedź winnicę",
      gumbBrod: "Zapytaj nas",
      gumbBrodUrl: "Strona wypożyczalni",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Rodzinna winnica w rozkwicie, na granicy Podrawiny i pasma Kalnik. Graševina, sauvignon, riesling i wina musujące metodą tradycyjną – świeże, lekkie wina na letnie wieczory nad morzem. Chętnie polecimy Wam wino na Wasz pobyt." },
        more: { naslov: "Morze i plaże", tekst: "Kamieniste zatoczki i plaże w cieniu sosen są kilka minut od Waszych drzwi." },
        brod: { naslov: "Wynajem łodzi", tekst: "Odkryjcie ukryte zatoczki Krku od strony morza. W Malinskiej możecie wynająć motorówkę lub małą łódź, z uprawnieniami lub bez, na pół dnia albo cały dzień. Odezwijcie się – polecimy sprawdzoną wypożyczalnię i pomożemy w rezerwacji." },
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
      tekst: "Naše rodina má dvě místa, která milujeme: vinice na svazích Kalniku v Podrávině a domy u moře v Malinské. Ve vinici děláme moderní, lehká a elegantní vína a na Krku pečujeme o dovolenou, jakou máme rádi i my sami. Proto na vás v každém apartmánu čeká láhev našeho vína – abyste Podrávinu poznali s výhledem na moře.",
      gumb: "Poznejte naše vína",
    },
    naStolu: {
      naslov: "Na vašem stole",
      preporuka: { "house-art": "Šumivé víno u bazénu, na začátek letního večera.", marty: "Svěží bílé k západu slunce na terase.", eva: "K večeři na zahradě." },
      dobrodoslicaApartman: "V apartmánu na vás čeká uvítací láhev.",
      dobrodoslicaKuca: "V domě na vás čeká uvítací láhev.",
    },
    dozivljaji: {
      naslov: "Zážitky",
      uvod: "Malinska není jen ubytování. Tady jsou naše tipy na dny mezi pláží a večeří.",
      metaOpis: "Víno Kostanjevec, moře a pláže, výlety lodí a promenáda u moře v Malinske na ostrově Krk.",
      gumbVinarija: "Navštivte vinařství",
      gumbBrod: "Zeptejte se nás",
      gumbBrodUrl: "Stránka půjčovny",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Rodinné vinařství na vzestupu, na pomezí Podráviny a pohoří Kalnik. Graševina, sauvignon, ryzlink a šumivá vína klasickou metodou – svěží, lehká vína na letní večery u moře. Rádi vám doporučíme víno pro váš pobyt." },
        more: { naslov: "Moře a pláže", tekst: "Oblázkové zátoky a pláže ve stínu borovic jsou jen pár minut od vašich dveří." },
        brod: { naslov: "Pronájem lodi", tekst: "Objevte skryté zátoky Krku z moře. V Malinské si můžete pronajmout motorový člun nebo menší loďku, s průkazem i bez něj, na půl dne nebo na celý den. Ozvěte se nám – doporučíme vám ověřenou půjčovnu a pomůžeme s rezervací." },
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
      tekst: "Naša rodina má dve miesta, ktoré milujeme: vinice na svahoch Kalnika v Podrávine a domy pri mori v Malinskej. Vo vinici robíme moderné, ľahké a elegantné vína a na Krku sa staráme o dovolenku, akú máme radi aj my sami. Preto na vás v každom apartmáne čaká fľaša nášho vína – aby ste Podrávinu spoznali s výhľadom na more.",
      gumb: "Spoznajte naše vína",
    },
    naStolu: {
      naslov: "Na vašom stole",
      preporuka: { "house-art": "Šumivé víno pri bazéne, na začiatok letného večera.", marty: "Svieže biele k západu slnka na terase.", eva: "K večeri v záhrade." },
      dobrodoslicaApartman: "V apartmáne na vás čaká uvítacia fľaša.",
      dobrodoslicaKuca: "V dome na vás čaká uvítacia fľaša.",
    },
    dozivljaji: {
      naslov: "Zážitky",
      uvod: "Malinska nie je len ubytovanie. Tu sú naše tipy na dni medzi plážou a večerou.",
      metaOpis: "Víno Kostanjevec, more a pláže, výlety loďou a promenáda pri mori v Malinske na ostrove Krk.",
      gumbVinarija: "Navštívte vinárstvo",
      gumbBrod: "Opýtajte sa nás",
      gumbBrodUrl: "Stránka požičovne",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Rodinné vinárstvo na vzostupe, na pomedzí Podráviny a pohoria Kalnik. Graševina, sauvignon, rizling a šumivé vína klasickou metódou – svieže, ľahké vína na letné večery pri mori. Radi vám odporučíme víno pre váš pobyt." },
        more: { naslov: "More a pláže", tekst: "Kamienkové zátoky a pláže v tieni borovíc sú len pár minút od vašich dverí." },
        brod: { naslov: "Prenájom lode", tekst: "Objavte skryté zátoky Krku z mora. V Malinskej si môžete prenajať motorový čln alebo menšiu loďku, s preukazom aj bez neho, na pol dňa alebo celý deň. Ozvite sa nám – odporučíme vám overenú požičovňu a pomôžeme s rezerváciou." },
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

// Sadržaj o vinu: u produkciji samo uz VINO_AKTIVNO, lokalno uvijek (s oznakom).
export const PRIKAZI_VINO = VINO_AKTIVNO || PRIKAZI_TODO;
