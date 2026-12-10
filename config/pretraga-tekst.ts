import type { Locale } from "@/i18n/routing";

// Tekstovi za pretragu termina (kutija na početnoj i objektima, stranica
// /rezervacije/pretraga). Svih 8 jezika na jednom mjestu.

// TODO: udaljenost od plaže po objektu (npr. "300 m"). null = ikona se ne prikazuje.
export const BLIZINA_PLAZE: Record<"eva" | "marty" | "house-art", string | null> = {
  eva: null,
  marty: null,
  "house-art": null,
};

type Oblici = { one: string; few?: string; many?: string; other: string };

// Množina po pravilima jezika (hr/cs/sk: one/few/other, pl: one/few/many).
export function mnozina(locale: Locale, n: number, o: Oblici): string {
  const k = new Intl.PluralRules(locale).select(n) as keyof Oblici;
  return (o[k] ?? o.other).replace("#", String(n));
}

export type PretragaTekst = {
  naslovKutije: string;
  dolazak: string;
  odlazak: string;
  odrasli: string;
  djeca: string;
  djecaPomoc: string;
  objekt: string;
  sviObjekti: string;
  provjeri: string;
  kalendarLink: string;
  greskaDatumi: string;
  metaNaslov: string;
  naslov: string;
  noci: Oblici;
  osoba: Oblici;
  slobodnih: Oblici;
  spavaceSobe: Oblici;
  kupaone: Oblici;
  doOsoba: (n: number) => string;
  ukupno: string;
  poNoci: string;
  rezerviraj: string;
  nemaSlobodnih: string;
  nemaSlobodnihPomoc: string;
  prijedlozi: string;
  odCijena: (c: string) => string;
  bezPrijedloga: string;
  neispravanUpit: string;
  prosliDatum: string;
  predugo: (n: number) => string;
  promijeniPretragu: string;
  sveFotografije: (n: number) => string;
  zatvori: string;
  cijelaKuca: string;
  apartman: string;
  sadrzaj: { plaza: (m: string) => string; wifi: string; parking: string; terasa: string; bazen: string; klima: string; more: string };
  napomenaOsobe: (odrasli: number, djeca: number) => string;
};

const hr: PretragaTekst = {
  naslovKutije: "Najbolja cijena uz direktnu rezervaciju",
  dolazak: "Dolazak",
  odlazak: "Odlazak",
  odrasli: "Odrasli",
  djeca: "Djeca",
  djecaPomoc: "0–17 godina",
  objekt: "Objekt",
  sviObjekti: "Svi objekti",
  provjeri: "Provjeri dostupnost",
  kalendarLink: "Pogledaj kalendar dostupnosti",
  greskaDatumi: "Odlazak mora biti nakon dolaska.",
  metaNaslov: "Slobodni smještaj | Malinska Stay",
  naslov: "Slobodni smještaj",
  noci: { one: "# noć", few: "# noći", other: "# noći" },
  osoba: { one: "# osoba", few: "# osobe", other: "# osoba" },
  slobodnih: { one: "# slobodna jedinica", few: "# slobodne jedinice", other: "# slobodnih jedinica" },
  spavaceSobe: { one: "# spavaća soba", few: "# spavaće sobe", other: "# spavaćih soba" },
  kupaone: { one: "# kupaona", few: "# kupaone", other: "# kupaona" },
  doOsoba: (n) => `do ${n} osoba`,
  ukupno: "ukupno",
  poNoci: "/ noć",
  rezerviraj: "Rezerviraj",
  nemaSlobodnih: "Nema slobodnih jedinica za te datume",
  nemaSlobodnihPomoc: "Pokušajte s drugim datumima ili manjim brojem osoba.",
  prijedlozi: "Najbliži slobodni termini iste duljine",
  odCijena: (c) => `od ${c}`,
  bezPrijedloga: "U blizini odabranih datuma nema slobodnog termina iste duljine.",
  neispravanUpit: "Odaberite datum dolaska i odlaska.",
  prosliDatum: "Datum dolaska je u prošlosti.",
  predugo: (n) => `Najdulji boravak kroz pretragu je ${n} noći — za dulji boravak javite nam se.`,
  promijeniPretragu: "Promijeni pretragu",
  sveFotografije: (n) => `Sve fotografije (${n})`,
  zatvori: "Zatvori",
  cijelaKuca: "Cijela kuća",
  apartman: "Apartman",
  sadrzaj: { plaza: (m) => `Plaža ${m}`, wifi: "WiFi", parking: "Parking", terasa: "Terasa", bazen: "Bazen", klima: "Klima", more: "Pogled na more" },
  napomenaOsobe: (o, d) => `Odrasli: ${o}, djeca: ${d}`,
};

const en: PretragaTekst = {
  naslovKutije: "Best price when you book direct",
  dolazak: "Check-in",
  odlazak: "Check-out",
  odrasli: "Adults",
  djeca: "Children",
  djecaPomoc: "Ages 0–17",
  objekt: "Property",
  sviObjekti: "All properties",
  provjeri: "Check availability",
  kalendarLink: "View availability calendar",
  greskaDatumi: "Check-out must be after check-in.",
  metaNaslov: "Available accommodation | Malinska Stay",
  naslov: "Available accommodation",
  noci: { one: "# night", other: "# nights" },
  osoba: { one: "# guest", other: "# guests" },
  slobodnih: { one: "# available unit", other: "# available units" },
  spavaceSobe: { one: "# bedroom", other: "# bedrooms" },
  kupaone: { one: "# bathroom", other: "# bathrooms" },
  doOsoba: (n) => `up to ${n} guests`,
  ukupno: "total",
  poNoci: "/ night",
  rezerviraj: "Book",
  nemaSlobodnih: "No units available for these dates",
  nemaSlobodnihPomoc: "Try different dates or fewer guests.",
  prijedlozi: "Nearest available dates of the same length",
  odCijena: (c) => `from ${c}`,
  bezPrijedloga: "No available dates of the same length near your selection.",
  neispravanUpit: "Choose your check-in and check-out dates.",
  prosliDatum: "The check-in date is in the past.",
  predugo: (n) => `Search covers stays of up to ${n} nights — contact us for a longer stay.`,
  promijeniPretragu: "Change search",
  sveFotografije: (n) => `All photos (${n})`,
  zatvori: "Close",
  cijelaKuca: "Entire house",
  apartman: "Apartment",
  sadrzaj: { plaza: (m) => `Beach ${m}`, wifi: "WiFi", parking: "Parking", terasa: "Terrace", bazen: "Pool", klima: "Air conditioning", more: "Sea view" },
  napomenaOsobe: (o, d) => `Adults: ${o}, children: ${d}`,
};

const de: PretragaTekst = {
  naslovKutije: "Bester Preis bei Direktbuchung",
  dolazak: "Anreise",
  odlazak: "Abreise",
  odrasli: "Erwachsene",
  djeca: "Kinder",
  djecaPomoc: "0–17 Jahre",
  objekt: "Unterkunft",
  sviObjekti: "Alle Unterkünfte",
  provjeri: "Verfügbarkeit prüfen",
  kalendarLink: "Verfügbarkeitskalender ansehen",
  greskaDatumi: "Die Abreise muss nach der Anreise liegen.",
  metaNaslov: "Freie Unterkünfte | Malinska Stay",
  naslov: "Freie Unterkünfte",
  noci: { one: "# Nacht", other: "# Nächte" },
  osoba: { one: "# Person", other: "# Personen" },
  slobodnih: { one: "# freie Einheit", other: "# freie Einheiten" },
  spavaceSobe: { one: "# Schlafzimmer", other: "# Schlafzimmer" },
  kupaone: { one: "# Badezimmer", other: "# Badezimmer" },
  doOsoba: (n) => `bis ${n} Personen`,
  ukupno: "gesamt",
  poNoci: "/ Nacht",
  rezerviraj: "Buchen",
  nemaSlobodnih: "Für diese Daten ist keine Einheit frei",
  nemaSlobodnihPomoc: "Versuchen Sie andere Daten oder weniger Personen.",
  prijedlozi: "Nächste freie Termine gleicher Dauer",
  odCijena: (c) => `ab ${c}`,
  bezPrijedloga: "In der Nähe Ihrer Daten gibt es keinen freien Termin gleicher Dauer.",
  neispravanUpit: "Wählen Sie An- und Abreisedatum.",
  prosliDatum: "Das Anreisedatum liegt in der Vergangenheit.",
  predugo: (n) => `Die Suche umfasst Aufenthalte bis ${n} Nächte — für längere Aufenthalte kontaktieren Sie uns.`,
  promijeniPretragu: "Suche ändern",
  sveFotografije: (n) => `Alle Fotos (${n})`,
  zatvori: "Schließen",
  cijelaKuca: "Ganzes Haus",
  apartman: "Apartment",
  sadrzaj: { plaza: (m) => `Strand ${m}`, wifi: "WLAN", parking: "Parkplatz", terasa: "Terrasse", bazen: "Pool", klima: "Klimaanlage", more: "Meerblick" },
  napomenaOsobe: (o, d) => `Erwachsene: ${o}, Kinder: ${d}`,
};

const it: PretragaTekst = {
  naslovKutije: "Miglior prezzo prenotando direttamente",
  dolazak: "Arrivo",
  odlazak: "Partenza",
  odrasli: "Adulti",
  djeca: "Bambini",
  djecaPomoc: "0–17 anni",
  objekt: "Struttura",
  sviObjekti: "Tutte le strutture",
  provjeri: "Verifica disponibilità",
  kalendarLink: "Vedi il calendario disponibilità",
  greskaDatumi: "La partenza deve essere dopo l'arrivo.",
  metaNaslov: "Alloggi disponibili | Malinska Stay",
  naslov: "Alloggi disponibili",
  noci: { one: "# notte", other: "# notti" },
  osoba: { one: "# ospite", other: "# ospiti" },
  slobodnih: { one: "# unità disponibile", other: "# unità disponibili" },
  spavaceSobe: { one: "# camera da letto", other: "# camere da letto" },
  kupaone: { one: "# bagno", other: "# bagni" },
  doOsoba: (n) => `fino a ${n} ospiti`,
  ukupno: "totale",
  poNoci: "/ notte",
  rezerviraj: "Prenota",
  nemaSlobodnih: "Nessuna unità disponibile per queste date",
  nemaSlobodnihPomoc: "Prova altre date o un numero minore di ospiti.",
  prijedlozi: "Date libere più vicine della stessa durata",
  odCijena: (c) => `da ${c}`,
  bezPrijedloga: "Nessuna data libera della stessa durata vicino alla tua scelta.",
  neispravanUpit: "Scegli le date di arrivo e partenza.",
  prosliDatum: "La data di arrivo è nel passato.",
  predugo: (n) => `La ricerca copre soggiorni fino a ${n} notti — per soggiorni più lunghi contattaci.`,
  promijeniPretragu: "Modifica ricerca",
  sveFotografije: (n) => `Tutte le foto (${n})`,
  zatvori: "Chiudi",
  cijelaKuca: "Casa intera",
  apartman: "Appartamento",
  sadrzaj: { plaza: (m) => `Spiaggia ${m}`, wifi: "WiFi", parking: "Parcheggio", terasa: "Terrazza", bazen: "Piscina", klima: "Aria condizionata", more: "Vista mare" },
  napomenaOsobe: (o, d) => `Adulti: ${o}, bambini: ${d}`,
};

const hu: PretragaTekst = {
  naslovKutije: "Legjobb ár közvetlen foglalással",
  dolazak: "Érkezés",
  odlazak: "Távozás",
  odrasli: "Felnőttek",
  djeca: "Gyerekek",
  djecaPomoc: "0–17 év",
  objekt: "Szálláshely",
  sviObjekti: "Minden szálláshely",
  provjeri: "Elérhetőség ellenőrzése",
  kalendarLink: "Foglaltsági naptár megtekintése",
  greskaDatumi: "A távozásnak az érkezés után kell lennie.",
  metaNaslov: "Szabad szállások | Malinska Stay",
  naslov: "Szabad szállások",
  noci: { one: "# éj", other: "# éj" },
  osoba: { one: "# fő", other: "# fő" },
  slobodnih: { one: "# szabad egység", other: "# szabad egység" },
  spavaceSobe: { one: "# hálószoba", other: "# hálószoba" },
  kupaone: { one: "# fürdőszoba", other: "# fürdőszoba" },
  doOsoba: (n) => `legfeljebb ${n} fő`,
  ukupno: "összesen",
  poNoci: "/ éj",
  rezerviraj: "Foglalás",
  nemaSlobodnih: "Ezekre a napokra nincs szabad egység",
  nemaSlobodnihPomoc: "Próbáljon más dátumot vagy kevesebb főt.",
  prijedlozi: "A legközelebbi szabad, azonos hosszúságú időszakok",
  odCijena: (c) => `${c}-tól`,
  bezPrijedloga: "A választott dátumok közelében nincs azonos hosszúságú szabad időszak.",
  neispravanUpit: "Válassza ki az érkezés és a távozás dátumát.",
  prosliDatum: "Az érkezés dátuma a múltban van.",
  predugo: (n) => `A keresés legfeljebb ${n} éjszakás tartózkodásra vonatkozik — hosszabb tartózkodáshoz írjon nekünk.`,
  promijeniPretragu: "Keresés módosítása",
  sveFotografije: (n) => `Összes fotó (${n})`,
  zatvori: "Bezárás",
  cijelaKuca: "Az egész ház",
  apartman: "Apartman",
  sadrzaj: { plaza: (m) => `Strand ${m}`, wifi: "WiFi", parking: "Parkolás", terasa: "Terasz", bazen: "Medence", klima: "Légkondi", more: "Tengerre néző" },
  napomenaOsobe: (o, d) => `Felnőttek: ${o}, gyerekek: ${d}`,
};

const pl: PretragaTekst = {
  naslovKutije: "Najlepsza cena przy rezerwacji bezpośredniej",
  dolazak: "Przyjazd",
  odlazak: "Wyjazd",
  odrasli: "Dorośli",
  djeca: "Dzieci",
  djecaPomoc: "0–17 lat",
  objekt: "Obiekt",
  sviObjekti: "Wszystkie obiekty",
  provjeri: "Sprawdź dostępność",
  kalendarLink: "Zobacz kalendarz dostępności",
  greskaDatumi: "Wyjazd musi być po przyjeździe.",
  metaNaslov: "Wolne noclegi | Malinska Stay",
  naslov: "Wolne noclegi",
  noci: { one: "# noc", few: "# noce", many: "# nocy", other: "# nocy" },
  osoba: { one: "# osoba", few: "# osoby", many: "# osób", other: "# osoby" },
  slobodnih: { one: "# wolna jednostka", few: "# wolne jednostki", many: "# wolnych jednostek", other: "# wolnych jednostek" },
  spavaceSobe: { one: "# sypialnia", few: "# sypialnie", many: "# sypialni", other: "# sypialni" },
  kupaone: { one: "# łazienka", few: "# łazienki", many: "# łazienek", other: "# łazienek" },
  doOsoba: (n) => `do ${n} osób`,
  ukupno: "łącznie",
  poNoci: "/ noc",
  rezerviraj: "Rezerwuj",
  nemaSlobodnih: "Brak wolnych jednostek w tych terminach",
  nemaSlobodnihPomoc: "Spróbuj innych dat lub mniejszej liczby osób.",
  prijedlozi: "Najbliższe wolne terminy tej samej długości",
  odCijena: (c) => `od ${c}`,
  bezPrijedloga: "W pobliżu wybranych dat nie ma wolnego terminu tej samej długości.",
  neispravanUpit: "Wybierz datę przyjazdu i wyjazdu.",
  prosliDatum: "Data przyjazdu jest w przeszłości.",
  predugo: (n) => `Wyszukiwarka obejmuje pobyty do ${n} nocy — w sprawie dłuższego pobytu skontaktuj się z nami.`,
  promijeniPretragu: "Zmień wyszukiwanie",
  sveFotografije: (n) => `Wszystkie zdjęcia (${n})`,
  zatvori: "Zamknij",
  cijelaKuca: "Cały dom",
  apartman: "Apartament",
  sadrzaj: { plaza: (m) => `Plaża ${m}`, wifi: "WiFi", parking: "Parking", terasa: "Taras", bazen: "Basen", klima: "Klimatyzacja", more: "Widok na morze" },
  napomenaOsobe: (o, d) => `Dorośli: ${o}, dzieci: ${d}`,
};

const cs: PretragaTekst = {
  naslovKutije: "Nejlepší cena při přímé rezervaci",
  dolazak: "Příjezd",
  odlazak: "Odjezd",
  odrasli: "Dospělí",
  djeca: "Děti",
  djecaPomoc: "0–17 let",
  objekt: "Objekt",
  sviObjekti: "Všechny objekty",
  provjeri: "Ověřit dostupnost",
  kalendarLink: "Zobrazit kalendář obsazenosti",
  greskaDatumi: "Odjezd musí být po příjezdu.",
  metaNaslov: "Volné ubytování | Malinska Stay",
  naslov: "Volné ubytování",
  noci: { one: "# noc", few: "# noci", many: "# noci", other: "# nocí" },
  osoba: { one: "# osoba", few: "# osoby", many: "# osoby", other: "# osob" },
  slobodnih: { one: "# volná jednotka", few: "# volné jednotky", many: "# volné jednotky", other: "# volných jednotek" },
  spavaceSobe: { one: "# ložnice", few: "# ložnice", many: "# ložnice", other: "# ložnic" },
  kupaone: { one: "# koupelna", few: "# koupelny", many: "# koupelny", other: "# koupelen" },
  doOsoba: (n) => `až ${n} osob`,
  ukupno: "celkem",
  poNoci: "/ noc",
  rezerviraj: "Rezervovat",
  nemaSlobodnih: "Pro tyto termíny není volná žádná jednotka",
  nemaSlobodnihPomoc: "Zkuste jiné termíny nebo menší počet osob.",
  prijedlozi: "Nejbližší volné termíny stejné délky",
  odCijena: (c) => `od ${c}`,
  bezPrijedloga: "V blízkosti zvolených dat není volný termín stejné délky.",
  neispravanUpit: "Vyberte datum příjezdu a odjezdu.",
  prosliDatum: "Datum příjezdu je v minulosti.",
  predugo: (n) => `Vyhledávání pokrývá pobyty do ${n} nocí — kvůli delšímu pobytu nás kontaktujte.`,
  promijeniPretragu: "Změnit vyhledávání",
  sveFotografije: (n) => `Všechny fotografie (${n})`,
  zatvori: "Zavřít",
  cijelaKuca: "Celý dům",
  apartman: "Apartmán",
  sadrzaj: { plaza: (m) => `Pláž ${m}`, wifi: "WiFi", parking: "Parkování", terasa: "Terasa", bazen: "Bazén", klima: "Klimatizace", more: "Výhled na moře" },
  napomenaOsobe: (o, d) => `Dospělí: ${o}, děti: ${d}`,
};

const sk: PretragaTekst = {
  naslovKutije: "Najlepšia cena pri priamej rezervácii",
  dolazak: "Príchod",
  odlazak: "Odchod",
  odrasli: "Dospelí",
  djeca: "Deti",
  djecaPomoc: "0–17 rokov",
  objekt: "Objekt",
  sviObjekti: "Všetky objekty",
  provjeri: "Overiť dostupnosť",
  kalendarLink: "Zobraziť kalendár obsadenosti",
  greskaDatumi: "Odchod musí byť po príchode.",
  metaNaslov: "Voľné ubytovanie | Malinska Stay",
  naslov: "Voľné ubytovanie",
  noci: { one: "# noc", few: "# noci", many: "# noci", other: "# nocí" },
  osoba: { one: "# osoba", few: "# osoby", many: "# osoby", other: "# osôb" },
  slobodnih: { one: "# voľná jednotka", few: "# voľné jednotky", many: "# voľné jednotky", other: "# voľných jednotiek" },
  spavaceSobe: { one: "# spálňa", few: "# spálne", many: "# spálne", other: "# spální" },
  kupaone: { one: "# kúpeľňa", few: "# kúpeľne", many: "# kúpeľne", other: "# kúpeľní" },
  doOsoba: (n) => `až ${n} osôb`,
  ukupno: "spolu",
  poNoci: "/ noc",
  rezerviraj: "Rezervovať",
  nemaSlobodnih: "Na tieto termíny nie je voľná žiadna jednotka",
  nemaSlobodnihPomoc: "Skúste iné termíny alebo menší počet osôb.",
  prijedlozi: "Najbližšie voľné termíny rovnakej dĺžky",
  odCijena: (c) => `od ${c}`,
  bezPrijedloga: "V blízkosti zvolených dátumov nie je voľný termín rovnakej dĺžky.",
  neispravanUpit: "Vyberte dátum príchodu a odchodu.",
  prosliDatum: "Dátum príchodu je v minulosti.",
  predugo: (n) => `Vyhľadávanie pokrýva pobyty do ${n} nocí — kvôli dlhšiemu pobytu nás kontaktujte.`,
  promijeniPretragu: "Zmeniť vyhľadávanie",
  sveFotografije: (n) => `Všetky fotografie (${n})`,
  zatvori: "Zavrieť",
  cijelaKuca: "Celý dom",
  apartman: "Apartmán",
  sadrzaj: { plaza: (m) => `Pláž ${m}`, wifi: "WiFi", parking: "Parkovanie", terasa: "Terasa", bazen: "Bazén", klima: "Klimatizácia", more: "Výhľad na more" },
  napomenaOsobe: (o, d) => `Dospelí: ${o}, deti: ${d}`,
};

const TEKST: Record<Locale, PretragaTekst> = { hr, en, de, it, hu, pl, cs, sk };

export function pretragaTekst(locale: string): PretragaTekst {
  return TEKST[locale as Locale] ?? hr;
}

export function formatEur(locale: string, iznos: number): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: Number.isInteger(iznos) ? 0 : 2,
  }).format(iznos);
}
