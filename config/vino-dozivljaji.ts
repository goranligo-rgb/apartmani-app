import type { Locale } from "@/i18n/routing";

// ── Koncept "Od vinograda do mora" ───────────────────────────────────────────
// SAV sadržaj na jednom mjestu: fotografije, vina, URL vinarije i tekstovi
// u svih 8 jezika. Sve označeno TODO čeka vlasnika.
// Vrijednost null = još nije zadano: u produkciji se taj dio NE prikazuje,
// lokalno (npm run dev) piše crveni "TODO".

const SB = "https://ecusaamenaodaimcmrda.supabase.co/storage/v1/object/public/slike/uploads/";

// Prekidači za vino na javnoj stranici. false = u produkciji se ne prikazuje;
// lokalno (npm run dev) se vidi uz crvenu oznaku. Uključuje vlasnik.
export const VINO_DOZIVLJAJI = true; // blok 01 "Vino Kostanjevec" na /dozivljaji
export const VINO_OBJEKTI = true; // blok "Na vašem stolu" na stranicama objekata
export const BOCA_DOBRODOSLICE = true; // rečenica o boci dobrodošlice u "Na vašem stolu"
export const VINO_POCETNA = false; // sekcija "Od vinograda do mora" (čeka fotografiju vinograda u admin → Naslovne slike)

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
  { id: "more", foto: FOTO.more, todo: false, vinarija: false },
  { id: "brod", foto: FOTO.brod, todo: false, vinarija: false },
  { id: "setnica", foto: FOTO.setnica, todo: false, vinarija: false },
] as const;

export type DozivljajId = (typeof DOZIVLJAJI)[number]["id"];

type Tekst = {
  nav: string;
  obitelj: { footer: string; vlasnik: string }; // podnožje svih stranica, uvod objekta
  odCijena: (cijena: number) => string;
  sekcija: { eyebrow: string; naslov: string; tekst: string; gumb: string; obitelj: string };
  naStolu: {
    naslov: string;
    preporuka: Record<ObjektVino, string>;
    dobrodoslicaApartman: string;
    dobrodoslicaKuca: string;
  };
  dozivljaji: {
    naslov: string;
    uvod: string;
    metaOpis: string;
    gumbVinarija: string;
    gumbBrod: string; // bez NAJAM_BRODA_URL: WhatsApp
    gumbBrodUrl: string; // s NAJAM_BRODA_URL: stranica iznajmljivača
    blokovi: Record<DozivljajId, { naslov: string; tekst: string }>;
  };
};

export const TEKST: Record<Locale, Tekst> = {
  hr: {
    nav: "Doživljaji",
    obitelj: { footer: "Obiteljski apartmani i kuća obitelji Kostanjevec", vlasnik: "Vlasnik: obitelj Kostanjevec." },
    odCijena: (c) => `od ${c} € / noć`,
    sekcija: {
      eyebrow: "Vino · more · dom",
      naslov: "Od vinograda do mora",
      tekst: "Naša obitelj ima dva mjesta koja volimo: vinograde na obroncima Kalnika u Podravini i kuće uz more u Malinskoj. U vinogradu radimo moderna, lagana i elegantna vina, a na Krku čuvamo odmor kakav i sami volimo. Zato vas u svakom apartmanu čeka boca našeg vina – da Podravinu upoznate uz pogled na more.",
      gumb: "Upoznajte naša vina",
      obitelj: "Obitelj Kostanjevec – vinogradi na obroncima Kalnika i kuće uz more u Malinskoj.",
    },
    naStolu: {
      naslov: "Na vašem stolu",
      preporuka: { "house-art": "Pjenušac uz bazen, za početak ljetne večeri.", marty: "Svježe bijelo uz zalazak sunca na terasi.", eva: "Uz večeru u vrtu." },
      dobrodoslicaApartman: "Dobrodošlicu vam želi obitelj Kostanjevec – u apartmanu vas čeka boca vina iz naše vinarije.",
      dobrodoslicaKuca: "Dobrodošlicu vam želi obitelj Kostanjevec – u kući vas čeka boca vina iz naše vinarije.",
    },
    dozivljaji: {
      naslov: "Doživljaji",
      uvod: "Malinska nije samo mjesto za spavanje. Ovdje dani teku sporije – jutarnja kava uz more, kupanje u uvalama, večera uz zalazak sunca. Izdvojili smo ono što i sami najviše volimo, a za sve ostalo slobodno nas pitajte.",
      metaOpis: "Vino Kostanjevec, more i plaže, izlet brodom i šetnica uz more u Malinskoj na otoku Krku.",
      gumbVinarija: "Posjetite vinariju",
      gumbBrod: "Pitajte nas",
      gumbBrodUrl: "Posjetite iznajmljivača",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Apartmane i kuću u Malinskoj vodi obitelj Kostanjevec – ista obitelj koja na obroncima Kalnika njeguje Vinariju Kostanjevec. Vinogradi su mladi, a cilj od prvog dana isti: moderna, lagana i elegantna vina koja se piju s užitkom. Graševina, sauvignon i rizling svježi su i voćni, a pjenušce radimo klasičnom metodom, s drugim vrenjem u boci. Bocu našeg vina naći ćete u svom apartmanu, a rado ćemo vam preporučiti i vino za posebnu večeru." },
        more: { naslov: "More i plaže", tekst: "Malinska je poznata po bistrom moru i plažama u hladu borova. Do mora se dolazi pješice, a uz obalu se nižu šljunčane uvale, kamene ploče za sunčanje i plaže prikladne za djecu, s plitkim ulazom u more. Za mirnije kupanje preporučujemo jutro ili kasno poslijepodne, kad je svjetlo najljepše. Pitajte nas za naše omiljene uvale – neke se znaju samo kad vam ih netko pokaže." },
        brod: { naslov: "Najam broda", tekst: "Otok Krk najljepše se vidi s mora. U Malinskoj možete unajmiti gliser ili brodicu, s dozvolom ili bez nje, na pola dana ili cijeli dan, i obići skrivene uvale do kojih se kopnom teško dolazi. Javite nam se – preporučit ćemo provjerenog iznajmljivača i pomoći oko rezervacije." },
        setnica: { naslov: "Šetnica uz more", tekst: "Šetnica uz more vodi kroz centar Malinske, pokraj luke i kroz borovu šumu uz obalu. Idealna je za jutarnje trčanje, popodnevnu šetnju s djecom ili večernji izlazak na sladoled i večeru u nekom od restorana uz more. Navečer, kad se upale svjetla u luci, Malinska je najljepša." },
      },
    },
  },
  en: {
    nav: "Experiences",
    obitelj: { footer: "Family-run apartments and house of the Kostanjevec family", vlasnik: "Owner: the Kostanjevec family." },
    odCijena: (c) => `from €${c} / night`,
    sekcija: {
      eyebrow: "Wine · sea · home",
      naslov: "From vineyard to sea",
      tekst: "Our family has two places we love: the vineyards on the slopes of Kalnik in Podravina and our houses by the sea in Malinska. In the vineyard we make modern, light and elegant wines, and on Krk we look after the kind of holiday we love ourselves. That is why a bottle of our wine awaits you in every apartment – so you can get to know Podravina with a view of the sea.",
      gumb: "Discover our wines",
      obitelj: "The Kostanjevec family – vineyards on the slopes of Kalnik and houses by the sea in Malinska.",
    },
    naStolu: {
      naslov: "On your table",
      preporuka: { "house-art": "Sparkling wine by the pool, to start a summer evening.", marty: "A fresh white for the sunset on the terrace.", eva: "For dinner in the garden." },
      dobrodoslicaApartman: "The Kostanjevec family welcomes you – a bottle of wine from our winery awaits you in your apartment.",
      dobrodoslicaKuca: "The Kostanjevec family welcomes you – a bottle of wine from our winery awaits you in the house.",
    },
    dozivljaji: {
      naslov: "Experiences",
      uvod: "Malinska is more than a place to sleep. Here the days run slower – morning coffee by the sea, a swim in the coves, dinner at sunset. We have picked out what we love most ourselves, and for anything else, just ask us.",
      metaOpis: "Kostanjevec wine, sea and beaches, boat trips and the seaside promenade in Malinska on the island of Krk.",
      gumbVinarija: "Visit the winery",
      gumbBrod: "Ask us",
      gumbBrodUrl: "Visit the rental",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "The apartments and the house in Malinska are run by the Kostanjevec family – the same family that tends Vinarija Kostanjevec on the slopes of Kalnik. The vineyards are young, and the goal has been the same from day one: modern, light and elegant wines that are a pleasure to drink. Our Graševina, Sauvignon and Riesling are fresh and fruity, and we make our sparkling wines by the traditional method, with a second fermentation in the bottle. You will find a bottle of our wine in your apartment, and we will gladly recommend a wine for a special dinner too." },
        more: { naslov: "Sea and beaches", tekst: "Malinska is known for its clear sea and beaches in the shade of pine trees. The sea is within walking distance, and along the coast you will find pebble coves, flat stone slabs for sunbathing and child-friendly beaches with a gentle entry into the water. For a quieter swim we recommend the morning or late afternoon, when the light is at its most beautiful. Ask us about our favourite coves – some you only find when someone shows you the way." },
        brod: { naslov: "Boat rental", tekst: "The island of Krk is at its most beautiful from the sea. In Malinska you can rent a speedboat or a small boat, with or without a licence, for half a day or a full day, and explore hidden coves that are hard to reach by land. Get in touch – we will recommend a trusted rental and help with the booking." },
        setnica: { naslov: "Seaside promenade", tekst: "The seaside promenade runs through the centre of Malinska, past the harbour and through the pine forest along the coast. It is perfect for a morning run, an afternoon walk with the children or an evening out for ice cream and dinner at one of the restaurants by the sea. In the evening, when the lights come on in the harbour, Malinska is at its loveliest." },
      },
    },
  },
  de: {
    nav: "Erlebnisse",
    obitelj: { footer: "Familiengeführte Apartments und Haus der Familie Kostanjevec", vlasnik: "Eigentümer: Familie Kostanjevec." },
    odCijena: (c) => `ab ${c} € / Nacht`,
    sekcija: {
      eyebrow: "Wein · Meer · Zuhause",
      naslov: "Vom Weinberg ans Meer",
      tekst: "Unsere Familie hat zwei Orte, die wir lieben: die Weinberge an den Hängen des Kalnik in der Podravina und unsere Häuser am Meer in Malinska. Im Weinberg machen wir moderne, leichte und elegante Weine, und auf Krk pflegen wir einen Urlaub, wie wir ihn selbst mögen. Deshalb wartet in jedem Apartment eine Flasche unseres Weins auf Sie – damit Sie die Podravina mit Blick aufs Meer kennenlernen.",
      gumb: "Unsere Weine entdecken",
      obitelj: "Familie Kostanjevec – Weinberge an den Hängen des Kalnik und Häuser am Meer in Malinska.",
    },
    naStolu: {
      naslov: "Auf Ihrem Tisch",
      preporuka: { "house-art": "Sekt am Pool, zum Auftakt eines Sommerabends.", marty: "Ein frischer Weißer zum Sonnenuntergang auf der Terrasse.", eva: "Zum Abendessen im Garten." },
      dobrodoslicaApartman: "Familie Kostanjevec heißt Sie willkommen – in Ihrem Apartment erwartet Sie eine Flasche Wein aus unserem Weingut.",
      dobrodoslicaKuca: "Familie Kostanjevec heißt Sie willkommen – im Haus erwartet Sie eine Flasche Wein aus unserem Weingut.",
    },
    dozivljaji: {
      naslov: "Erlebnisse",
      uvod: "Malinska ist mehr als ein Ort zum Schlafen. Hier vergehen die Tage langsamer – der Morgenkaffee am Meer, ein Bad in den Buchten, das Abendessen bei Sonnenuntergang. Wir haben zusammengestellt, was wir selbst am meisten lieben – und für alles andere fragen Sie uns einfach.",
      metaOpis: "Kostanjevec-Wein, Meer und Strände, Bootsausflüge und die Uferpromenade in Malinska auf der Insel Krk.",
      gumbVinarija: "Weingut besuchen",
      gumbBrod: "Fragen Sie uns",
      gumbBrodUrl: "Zum Vermieter",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Die Apartments und das Haus in Malinska führt die Familie Kostanjevec – dieselbe Familie, die an den Hängen des Kalnik das Weingut Vinarija Kostanjevec pflegt. Die Weinberge sind jung, das Ziel ist seit dem ersten Tag dasselbe: moderne, leichte und elegante Weine, die man mit Genuss trinkt. Graševina, Sauvignon und Riesling sind frisch und fruchtig, unsere Schaumweine entstehen nach klassischer Methode mit zweiter Gärung in der Flasche. Eine Flasche unseres Weins finden Sie in Ihrem Apartment – und gerne empfehlen wir Ihnen auch einen Wein für ein besonderes Abendessen." },
        more: { naslov: "Meer und Strände", tekst: "Malinska ist bekannt für sein klares Meer und Strände im Schatten der Pinien. Zum Meer geht man zu Fuß, und entlang der Küste reihen sich Kiesbuchten, flache Steinplatten zum Sonnen und kinderfreundliche Strände mit flachem Einstieg ins Wasser. Für ein ruhigeres Bad empfehlen wir den Morgen oder den späten Nachmittag, wenn das Licht am schönsten ist. Fragen Sie uns nach unseren Lieblingsbuchten – manche findet man nur, wenn sie einem jemand zeigt." },
        brod: { naslov: "Bootsverleih", tekst: "Die Insel Krk zeigt sich vom Meer aus am schönsten. In Malinska können Sie ein Motorboot oder ein kleines Boot mieten, mit oder ohne Bootsführerschein, für einen halben oder ganzen Tag, und versteckte Buchten erkunden, die über Land kaum erreichbar sind. Melden Sie sich bei uns – wir empfehlen Ihnen einen bewährten Vermieter und helfen bei der Reservierung." },
        setnica: { naslov: "Uferpromenade", tekst: "Die Uferpromenade führt durch das Zentrum von Malinska, vorbei am Hafen und durch den Pinienwald entlang der Küste. Sie ist ideal zum Joggen am Morgen, für einen Nachmittagsspaziergang mit den Kindern oder abends für ein Eis und ein Abendessen in einem der Restaurants am Meer. Am Abend, wenn im Hafen die Lichter angehen, ist Malinska am schönsten." },
      },
    },
  },
  it: {
    nav: "Esperienze",
    obitelj: { footer: "Appartamenti e casa a conduzione familiare della famiglia Kostanjevec", vlasnik: "Proprietari: famiglia Kostanjevec." },
    odCijena: (c) => `da ${c} € / notte`,
    sekcija: {
      eyebrow: "Vino · mare · casa",
      naslov: "Dalla vigna al mare",
      tekst: "La nostra famiglia ha due luoghi del cuore: i vigneti sulle pendici del Kalnik, in Podravina, e le case sul mare a Malinska. In vigna produciamo vini moderni, leggeri ed eleganti, e a Krk custodiamo la vacanza che piace anche a noi. Per questo in ogni appartamento vi aspetta una bottiglia del nostro vino – per conoscere la Podravina con vista sul mare.",
      gumb: "Scoprite i nostri vini",
      obitelj: "La famiglia Kostanjevec – vigneti sulle pendici del Kalnik e case sul mare a Malinska.",
    },
    naStolu: {
      naslov: "Sulla vostra tavola",
      preporuka: { "house-art": "Spumante a bordo piscina, per iniziare una sera d'estate.", marty: "Un bianco fresco per il tramonto in terrazza.", eva: "Per la cena in giardino." },
      dobrodoslicaApartman: "La famiglia Kostanjevec vi dà il benvenuto – nell'appartamento vi aspetta una bottiglia di vino della nostra cantina.",
      dobrodoslicaKuca: "La famiglia Kostanjevec vi dà il benvenuto – nella casa vi aspetta una bottiglia di vino della nostra cantina.",
    },
    dozivljaji: {
      naslov: "Esperienze",
      uvod: "Malinska non è solo un posto dove dormire. Qui le giornate scorrono più lente – il caffè del mattino in riva al mare, un bagno nelle calette, la cena al tramonto. Abbiamo scelto ciò che amiamo di più anche noi; per tutto il resto, chiedeteci pure.",
      metaOpis: "Vino Kostanjevec, mare e spiagge, gite in barca e la passeggiata sul mare a Malinska, sull'isola di Krk.",
      gumbVinarija: "Visitate la cantina",
      gumbBrod: "Chiedeteci",
      gumbBrodUrl: "Vai al noleggio",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Gli appartamenti e la casa a Malinska sono gestiti dalla famiglia Kostanjevec – la stessa famiglia che sulle pendici del Kalnik cura la cantina Vinarija Kostanjevec. I vigneti sono giovani e l'obiettivo è lo stesso dal primo giorno: vini moderni, leggeri ed eleganti, da bere con piacere. Graševina, Sauvignon e Riesling sono freschi e fruttati, mentre gli spumanti li produciamo con metodo classico, con seconda fermentazione in bottiglia. Troverete una bottiglia del nostro vino nel vostro appartamento, e saremo felici di consigliarvi anche un vino per una cena speciale." },
        more: { naslov: "Mare e spiagge", tekst: "Malinska è famosa per il mare limpido e le spiagge all'ombra dei pini. Al mare si arriva a piedi, e lungo la costa si susseguono calette di ciottoli, lastre di pietra per prendere il sole e spiagge adatte ai bambini, con un ingresso in acqua poco profondo. Per un bagno più tranquillo consigliamo la mattina o il tardo pomeriggio, quando la luce è più bella. Chiedeteci delle nostre calette preferite – alcune si scoprono solo se qualcuno ve le mostra." },
        brod: { naslov: "Noleggio barche", tekst: "L'isola di Krk si ammira al meglio dal mare. A Malinska potete noleggiare un motoscafo o una piccola barca, con o senza patente nautica, per mezza giornata o una giornata intera, e scoprire calette nascoste difficili da raggiungere via terra. Scriveteci – vi consiglieremo un noleggio di fiducia e vi aiuteremo con la prenotazione." },
        setnica: { naslov: "Passeggiata sul mare", tekst: "Il lungomare attraversa il centro di Malinska, passa accanto al porto e prosegue nella pineta lungo la costa. È ideale per una corsetta al mattino, una passeggiata pomeridiana con i bambini o un'uscita serale per un gelato e una cena in uno dei ristoranti sul mare. La sera, quando si accendono le luci del porto, Malinska è più bella che mai." },
      },
    },
  },
  hu: {
    nav: "Élmények",
    obitelj: { footer: "A Kostanjevec család családias apartmanjai és háza", vlasnik: "Tulajdonos: a Kostanjevec család." },
    odCijena: (c) => `${c} €-tól / éj`,
    sekcija: {
      eyebrow: "Bor · tenger · otthon",
      naslov: "A szőlőtől a tengerig",
      tekst: "Családunknak két kedves helye van: a szőlők a Kalnik lejtőin, Podravinában, és a tengerparti házak Malinskában. A szőlőben modern, könnyű és elegáns borokat készítünk, Krkön pedig olyan pihenést kínálunk, amilyet mi magunk is szeretünk. Ezért minden apartmanban egy üveg borunk várja Önöket – hogy tengerre néző kilátással ismerjék meg Podravinát.",
      gumb: "Ismerje meg borainkat",
      obitelj: "A Kostanjevec család – szőlők a Kalnik lejtőin és házak a tenger mellett Malinskában.",
    },
    naStolu: {
      naslov: "Az Ön asztalán",
      preporuka: { "house-art": "Pezsgő a medence mellett, a nyári este kezdetére.", marty: "Friss fehérbor a naplementéhez a teraszon.", eva: "A vacsorához a kertben." },
      dobrodoslicaApartman: "A Kostanjevec család üdvözli Önöket – az apartmanban egy üveg bor várja Önöket a pincészetünkből.",
      dobrodoslicaKuca: "A Kostanjevec család üdvözli Önöket – a házban egy üveg bor várja Önöket a pincészetünkből.",
    },
    dozivljaji: {
      naslov: "Élmények",
      uvod: "Malinska nem csupán egy hely, ahol aludni lehet. Itt lassabban telnek a napok – reggeli kávé a tenger mellett, fürdés az öblökben, vacsora naplementekor. Összegyűjtöttük, amit mi magunk is a legjobban szeretünk, minden másról pedig kérdezzenek bátran.",
      metaOpis: "Kostanjevec bor, tenger és strandok, hajókirándulás és tengerparti sétány Malinskában, Krk szigetén.",
      gumbVinarija: "Látogasson el a pincészetbe",
      gumbBrod: "Kérdezzen minket",
      gumbBrodUrl: "A bérbeadó oldala",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "A malinskai apartmanokat és házat a Kostanjevec család vezeti – ugyanaz a család, amely a Kalnik lejtőin a Vinarija Kostanjevec pincészetet gondozza. A szőlők fiatalok, a cél pedig az első naptól ugyanaz: modern, könnyű és elegáns borok, amelyeket öröm inni. A graševina, a sauvignon és a rizling friss és gyümölcsös, pezsgőinket pedig hagyományos eljárással, palackban történő második erjesztéssel készítjük. Apartmanjukban egy üveg borunk várja Önöket, és szívesen ajánlunk bort egy különleges vacsorához is." },
        more: { naslov: "Tenger és strandok", tekst: "Malinska a kristálytiszta tengeréről és a fenyők árnyékában fekvő strandjairól ismert. A tenger gyalog is elérhető, a part mentén pedig kavicsos öblök, napozásra alkalmas kőlapok és sekély vizű, gyerekbarát strandok sorakoznak. A nyugodtabb fürdéshez a reggelt vagy a késő délutánt ajánljuk, amikor a legszebb a fény. Kérdezzenek a kedvenc öbleinkről – némelyiket csak akkor találja meg az ember, ha valaki megmutatja." },
        brod: { naslov: "Hajóbérlés", tekst: "Krk szigete a tenger felől a legszebb. Malinskában motorcsónakot vagy kisebb hajót bérelhetnek, jogosítvánnyal vagy anélkül, fél vagy egész napra, és felfedezhetik a rejtett öblöket, amelyeket szárazföldön nehéz megközelíteni. Keressenek minket – ajánlunk megbízható bérbeadót, és segítünk a foglalásban." },
        setnica: { naslov: "Tengerparti sétány", tekst: "A tengerparti sétány Malinska központján át, a kikötő mellett és a part menti fenyőerdőn keresztül vezet. Ideális reggeli futáshoz, délutáni sétához a gyerekekkel, vagy esti fagyizáshoz és vacsorához a tengerparti éttermek egyikében. Este, amikor felgyúlnak a kikötő fényei, Malinska a legszebb." },
      },
    },
  },
  pl: {
    nav: "Atrakcje",
    obitelj: { footer: "Rodzinne apartamenty i dom rodziny Kostanjevec", vlasnik: "Właściciel: rodzina Kostanjevec." },
    odCijena: (c) => `od ${c} € / noc`,
    sekcija: {
      eyebrow: "Wino · morze · dom",
      naslov: "Od winnicy do morza",
      tekst: "Nasza rodzina ma dwa ukochane miejsca: winnice na zboczach Kalnika w Podrawinie i domy nad morzem w Malinskiej. W winnicy robimy nowoczesne, lekkie i eleganckie wina, a na Krku dbamy o wypoczynek, jaki sami lubimy. Dlatego w każdym apartamencie czeka na Was butelka naszego wina – byście poznali Podrawinę z widokiem na morze.",
      gumb: "Poznaj nasze wina",
      obitelj: "Rodzina Kostanjevec – winnice na zboczach Kalnika i domy nad morzem w Malinskiej.",
    },
    naStolu: {
      naslov: "Na Waszym stole",
      preporuka: { "house-art": "Wino musujące przy basenie, na początek letniego wieczoru.", marty: "Świeże białe do zachodu słońca na tarasie.", eva: "Do kolacji w ogrodzie." },
      dobrodoslicaApartman: "Rodzina Kostanjevec serdecznie Was wita – w apartamencie czeka na Was butelka wina z naszej winnicy.",
      dobrodoslicaKuca: "Rodzina Kostanjevec serdecznie Was wita – w domu czeka na Was butelka wina z naszej winnicy.",
    },
    dozivljaji: {
      naslov: "Atrakcje",
      uvod: "Malinska to coś więcej niż miejsce do spania. Tu dni płyną wolniej – poranna kawa nad morzem, kąpiel w zatoczkach, kolacja o zachodzie słońca. Wybraliśmy to, co sami kochamy najbardziej, a o całą resztę śmiało nas pytajcie.",
      metaOpis: "Wino Kostanjevec, morze i plaże, rejsy statkiem i promenada nad morzem w Malinskiej na wyspie Krk.",
      gumbVinarija: "Odwiedź winnicę",
      gumbBrod: "Zapytaj nas",
      gumbBrodUrl: "Strona wypożyczalni",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Apartamenty i dom w Malinskiej prowadzi rodzina Kostanjevec – ta sama, która na zboczach Kalnika prowadzi winnicę Vinarija Kostanjevec. Winorośle są młode, a cel od pierwszego dnia ten sam: nowoczesne, lekkie i eleganckie wina, które pije się z przyjemnością. Graševina, sauvignon i riesling są świeże i owocowe, a wina musujące robimy metodą tradycyjną, z drugą fermentacją w butelce. Butelkę naszego wina znajdziecie w swoim apartamencie, a chętnie polecimy Wam też wino na wyjątkową kolację." },
        more: { naslov: "Morze i plaże", tekst: "Malinska słynie z przejrzystego morza i plaż w cieniu sosen. Nad morze dojdziecie pieszo, a wzdłuż brzegu ciągną się kamieniste zatoczki, płaskie skały do opalania i plaże przyjazne dzieciom, z płytkim wejściem do wody. Na spokojniejszą kąpiel polecamy poranek lub późne popołudnie, gdy światło jest najpiękniejsze. Zapytajcie nas o nasze ulubione zatoczki – niektóre odkrywa się dopiero wtedy, gdy ktoś je pokaże." },
        brod: { naslov: "Wynajem łodzi", tekst: "Wyspa Krk najpiękniej wygląda od strony morza. W Malinskiej możecie wynająć motorówkę lub małą łódź, z uprawnieniami lub bez, na pół dnia albo cały dzień, i odwiedzić ukryte zatoczki, do których trudno dotrzeć lądem. Odezwijcie się – polecimy sprawdzoną wypożyczalnię i pomożemy w rezerwacji." },
        setnica: { naslov: "Promenada nad morzem", tekst: "Promenada nad morzem prowadzi przez centrum Malinskiej, obok portu i przez sosnowy las wzdłuż brzegu. Jest idealna na poranny jogging, popołudniowy spacer z dziećmi albo wieczorne wyjście na lody i kolację w jednej z restauracji nad morzem. Wieczorem, gdy w porcie zapalają się światła, Malinska jest najpiękniejsza." },
      },
    },
  },
  cs: {
    nav: "Zážitky",
    obitelj: { footer: "Rodinné apartmány a dům rodiny Kostanjevec", vlasnik: "Majitel: rodina Kostanjevec." },
    odCijena: (c) => `od ${c} € / noc`,
    sekcija: {
      eyebrow: "Víno · moře · domov",
      naslov: "Od vinice k moři",
      tekst: "Naše rodina má dvě místa, která milujeme: vinice na svazích Kalniku v Podrávině a domy u moře v Malinské. Ve vinici děláme moderní, lehká a elegantní vína a na Krku pečujeme o dovolenou, jakou máme rádi i my sami. Proto na vás v každém apartmánu čeká láhev našeho vína – abyste Podrávinu poznali s výhledem na moře.",
      gumb: "Poznejte naše vína",
      obitelj: "Rodina Kostanjevec – vinice na svazích Kalniku a domy u moře v Malinské.",
    },
    naStolu: {
      naslov: "Na vašem stole",
      preporuka: { "house-art": "Šumivé víno u bazénu, na začátek letního večera.", marty: "Svěží bílé k západu slunce na terase.", eva: "K večeři na zahradě." },
      dobrodoslicaApartman: "Rodina Kostanjevec vás srdečně vítá – v apartmánu na vás čeká láhev vína z našeho vinařství.",
      dobrodoslicaKuca: "Rodina Kostanjevec vás srdečně vítá – v domě na vás čeká láhev vína z našeho vinařství.",
    },
    dozivljaji: {
      naslov: "Zážitky",
      uvod: "Malinska není jen místo na přespání. Dny tu plynou pomaleji – ranní káva u moře, koupání v zátokách, večeře při západu slunce. Vybrali jsme to, co sami máme nejraději, a na všechno ostatní se nás klidně zeptejte.",
      metaOpis: "Víno Kostanjevec, moře a pláže, výlety lodí a promenáda u moře v Malinske na ostrově Krk.",
      gumbVinarija: "Navštivte vinařství",
      gumbBrod: "Zeptejte se nás",
      gumbBrodUrl: "Stránka půjčovny",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Apartmány a dům v Malinské provozuje rodina Kostanjevec – tatáž rodina, která na svazích Kalniku pečuje o vinařství Vinarija Kostanjevec. Vinice jsou mladé a cíl je od prvního dne stejný: moderní, lehká a elegantní vína, která se pijí s potěšením. Graševina, sauvignon a ryzlink jsou svěží a ovocné, šumivá vína vyrábíme klasickou metodou s druhým kvašením v lahvi. Láhev našeho vína najdete ve svém apartmánu a rádi vám doporučíme i víno ke slavnostní večeři." },
        more: { naslov: "Moře a pláže", tekst: "Malinska je známá čistým mořem a plážemi ve stínu borovic. K moři dojdete pěšky a podél pobřeží se střídají oblázkové zátoky, kamenné plotny na opalování a pláže vhodné pro děti s pozvolným vstupem do moře. Na klidnější koupání doporučujeme ráno nebo pozdní odpoledne, kdy je světlo nejkrásnější. Zeptejte se nás na naše oblíbené zátoky – některé najdete, jen když vám je někdo ukáže." },
        brod: { naslov: "Pronájem lodi", tekst: "Ostrov Krk je nejkrásnější z moře. V Malinské si můžete pronajmout motorový člun nebo menší loďku, s průkazem i bez něj, na půl dne nebo na celý den, a objevit skryté zátoky, kam se po souši dostanete jen těžko. Ozvěte se nám – doporučíme vám ověřenou půjčovnu a pomůžeme s rezervací." },
        setnica: { naslov: "Promenáda u moře", tekst: "Promenáda u moře vede centrem Malinské, kolem přístavu a borovým lesem podél pobřeží. Je ideální na ranní běh, odpolední procházku s dětmi nebo večerní zmrzlinu a večeři v některé z restaurací u moře. Večer, když se v přístavu rozsvítí světla, je Malinska nejkrásnější." },
      },
    },
  },
  sk: {
    nav: "Zážitky",
    obitelj: { footer: "Rodinné apartmány a dom rodiny Kostanjevec", vlasnik: "Majiteľ: rodina Kostanjevec." },
    odCijena: (c) => `od ${c} € / noc`,
    sekcija: {
      eyebrow: "Víno · more · domov",
      naslov: "Od vinice k moru",
      tekst: "Naša rodina má dve miesta, ktoré milujeme: vinice na svahoch Kalnika v Podrávine a domy pri mori v Malinskej. Vo vinici robíme moderné, ľahké a elegantné vína a na Krku sa staráme o dovolenku, akú máme radi aj my sami. Preto na vás v každom apartmáne čaká fľaša nášho vína – aby ste Podrávinu spoznali s výhľadom na more.",
      gumb: "Spoznajte naše vína",
      obitelj: "Rodina Kostanjevec – vinice na svahoch Kalnika a domy pri mori v Malinskej.",
    },
    naStolu: {
      naslov: "Na vašom stole",
      preporuka: { "house-art": "Šumivé víno pri bazéne, na začiatok letného večera.", marty: "Svieže biele k západu slnka na terase.", eva: "K večeri v záhrade." },
      dobrodoslicaApartman: "Rodina Kostanjevec vás srdečne víta – v apartmáne na vás čaká fľaša vína z nášho vinárstva.",
      dobrodoslicaKuca: "Rodina Kostanjevec vás srdečne víta – v dome na vás čaká fľaša vína z nášho vinárstva.",
    },
    dozivljaji: {
      naslov: "Zážitky",
      uvod: "Malinska nie je len miesto na prespanie. Dni tu plynú pomalšie – ranná káva pri mori, kúpanie v zátokách, večera pri západe slnka. Vybrali sme to, čo sami máme najradšej, a na všetko ostatné sa nás pokojne opýtajte.",
      metaOpis: "Víno Kostanjevec, more a pláže, výlety loďou a promenáda pri mori v Malinske na ostrove Krk.",
      gumbVinarija: "Navštívte vinárstvo",
      gumbBrod: "Opýtajte sa nás",
      gumbBrodUrl: "Stránka požičovne",
      blokovi: {
        vino: { naslov: "Vino Kostanjevec", tekst: "Apartmány a dom v Malinskej prevádzkuje rodina Kostanjevec – tá istá rodina, ktorá sa na svahoch Kalnika stará o vinárstvo Vinarija Kostanjevec. Vinice sú mladé a cieľ je od prvého dňa rovnaký: moderné, ľahké a elegantné vína, ktoré sa pijú s pôžitkom. Graševina, sauvignon a rizling sú svieže a ovocné, šumivé vína vyrábame klasickou metódou s druhým kvasením vo fľaši. Fľašu nášho vína nájdete vo svojom apartmáne a radi vám odporučíme aj víno na slávnostnú večeru." },
        more: { naslov: "More a pláže", tekst: "Malinska je známa čistým morom a plážami v tieni borovíc. K moru dôjdete pešo a pozdĺž pobrežia sa striedajú kamienkové zátoky, kamenné platne na opaľovanie a pláže vhodné pre deti s pozvoľným vstupom do mora. Na pokojnejšie kúpanie odporúčame ráno alebo neskoré popoludnie, keď je svetlo najkrajšie. Opýtajte sa nás na naše obľúbené zátoky – niektoré nájdete, len keď vám ich niekto ukáže." },
        brod: { naslov: "Prenájom lode", tekst: "Ostrov Krk je najkrajší z mora. V Malinskej si môžete prenajať motorový čln alebo menšiu loďku, s preukazom aj bez neho, na pol dňa alebo celý deň, a objaviť skryté zátoky, kam sa po súši dostanete len ťažko. Ozvite sa nám – odporučíme vám overenú požičovňu a pomôžeme s rezerváciou." },
        setnica: { naslov: "Promenáda pri mori", tekst: "Promenáda pri mori vedie centrom Malinskej, popri prístave a borovým lesom pozdĺž pobrežia. Je ideálna na ranný beh, popoludňajšiu prechádzku s deťmi alebo večerný výlet na zmrzlinu a večeru v niektorej z reštaurácií pri mori. Večer, keď sa v prístave rozsvietia svetlá, je Malinska najkrajšia." },
      },
    },
  },
};

export function tekstZa(locale: string): Tekst {
  return TEKST[(locale in TEKST ? locale : "hr") as Locale];
}

// TODO oznake vidi samo lokalni razvoj.
export const PRIKAZI_TODO = process.env.NODE_ENV !== "production";

// Dio o vinu: u produkciji samo ako je prekidač uključen, lokalno uvijek (s oznakom).
export const prikaziVino = (prekidac: boolean) => prekidac || PRIKAZI_TODO;
