import type { Locale } from "@/i18n/routing";

// Javni tekstovi kalendara dostupnosti (/kalendar), svih 8 jezika.
// Admin način (?admin=1) ostaje na hrvatskom.

export type KalendarTekst = {
  eyebrow: string;
  naslov: string;
  uvod: string;
  natrag: string;
  odabraniObjekt: string;
  objekti: string;
  odaberiteObjekt: string;
  jedinice: string;
  opis: Record<"House Art" | "Luxury Apartments Marty" | "Apartments Eva", string>;
  cijelaKuca: string;
  apartman: string;
  kapacitet: (osn: number, dod: number) => string;
  sobe: string;
  kupaone: string;
  slobodno: string;
  zauzeto: string;
  izvanSezone: string;
  odabrano: string;
  dolazakOdlazak: string;
  odlazakTip: string;
  dolazakTip: string;
  slobodnoTip: string;
  prethodni: string;
  sljedeci: string;
  odabraniTermin: string;
  noci: string;
  minBoravak: (n: number) => string;
  ukupno: string;
  rezerviraj: string;
  nedovoljnoNoci: string;
  heroNaslov: string;
  odaberiDolazak: string;
  odaberiOdlazak: string;
  dolazak: string;
  odlazak: string;
  ponisti: string;
  vasBoravak: string;
};

const hr: KalendarTekst = {
  eyebrow: "Malinska · Otok Krk",
  naslov: "Dostupnost",
  uvod: "Odaberite objekt, smještajnu jedinicu i provjerite slobodne termine za vaš boravak.",
  natrag: "← Početna",
  odabraniObjekt: "Odabrani objekt",
  objekti: "Objekti",
  odaberiteObjekt: "Odaberite objekt",
  jedinice: "Jedinice",
  opis: {
    "House Art": "Privatna kuća za obiteljski odmor",
    "Luxury Apartments Marty": "Apartmani s bazenom u Malinskoj",
    "Apartments Eva": "Tri apartmana za miran obiteljski odmor",
  },
  cijelaKuca: "Cijela kuća",
  apartman: "Apartman",
  kapacitet: (o, d) => `Kapacitet: ${o}${d ? ` + ${d}` : ""} osoba`,
  sobe: "Sobe",
  kupaone: "Kupaone",
  slobodno: "Slobodno",
  zauzeto: "Zauzeto",
  izvanSezone: "Izvan sezone",
  odabrano: "Odabrano",
  dolazakOdlazak: "Dolazak / odlazak",
  odlazakTip: "Dan odlaska — slobodno za novi dolazak",
  dolazakTip: "Dan dolaska — slobodno za odlazak",
  slobodnoTip: "Slobodno",
  prethodni: "Prethodni mjesec",
  sljedeci: "Sljedeći mjesec",
  odabraniTermin: "Odabrani termin",
  noci: "Noći",
  minBoravak: (n) => `minimalni boravak: ${n} noći`,
  ukupno: "Ukupno",
  rezerviraj: "Rezerviraj",
  nedovoljnoNoci: "Premalo noći",
  heroNaslov: "Odaberite svoj termin",
  odaberiDolazak: "Odaberite dan dolaska",
  odaberiOdlazak: "Sada odaberite dan odlaska",
  dolazak: "Dolazak",
  odlazak: "Odlazak",
  ponisti: "Poništi odabir",
  vasBoravak: "Vaš boravak",
};

const en: KalendarTekst = {
  eyebrow: "Malinska · Island of Krk",
  naslov: "Availability",
  uvod: "Choose a property and a unit, then check available dates for your stay.",
  natrag: "← Home",
  odabraniObjekt: "Selected property",
  objekti: "Properties",
  odaberiteObjekt: "Choose a property",
  jedinice: "Units",
  opis: {
    "House Art": "A private house for family holidays",
    "Luxury Apartments Marty": "Apartments with a pool in Malinska",
    "Apartments Eva": "Three apartments for a quiet family holiday",
  },
  cijelaKuca: "Entire house",
  apartman: "Apartment",
  kapacitet: (o, d) => `Capacity: ${o}${d ? ` + ${d}` : ""} guests`,
  sobe: "Bedrooms",
  kupaone: "Bathrooms",
  slobodno: "Available",
  zauzeto: "Booked",
  izvanSezone: "Off season",
  odabrano: "Selected",
  dolazakOdlazak: "Check-in / check-out",
  odlazakTip: "Check-out day — available for a new arrival",
  dolazakTip: "Check-in day — available for departure",
  slobodnoTip: "Available",
  prethodni: "Previous month",
  sljedeci: "Next month",
  odabraniTermin: "Selected dates",
  noci: "Nights",
  minBoravak: (n) => `minimum stay: ${n} nights`,
  ukupno: "Total",
  rezerviraj: "Book",
  nedovoljnoNoci: "Too few nights",
  heroNaslov: "Choose your dates",
  odaberiDolazak: "Choose your check-in day",
  odaberiOdlazak: "Now choose your check-out day",
  dolazak: "Check-in",
  odlazak: "Check-out",
  ponisti: "Clear dates",
  vasBoravak: "Your stay",
};

const de: KalendarTekst = {
  eyebrow: "Malinska · Insel Krk",
  naslov: "Verfügbarkeit",
  uvod: "Wählen Sie Unterkunft und Wohneinheit und prüfen Sie freie Termine für Ihren Aufenthalt.",
  natrag: "← Startseite",
  odabraniObjekt: "Gewählte Unterkunft",
  objekti: "Unterkünfte",
  odaberiteObjekt: "Unterkunft wählen",
  jedinice: "Einheiten",
  opis: {
    "House Art": "Privathaus für den Familienurlaub",
    "Luxury Apartments Marty": "Apartments mit Pool in Malinska",
    "Apartments Eva": "Drei Apartments für einen ruhigen Familienurlaub",
  },
  cijelaKuca: "Ganzes Haus",
  apartman: "Apartment",
  kapacitet: (o, d) => `Kapazität: ${o}${d ? ` + ${d}` : ""} Personen`,
  sobe: "Schlafzimmer",
  kupaone: "Badezimmer",
  slobodno: "Frei",
  zauzeto: "Belegt",
  izvanSezone: "Außerhalb der Saison",
  odabrano: "Ausgewählt",
  dolazakOdlazak: "An- / Abreise",
  odlazakTip: "Abreisetag — frei für neue Anreise",
  dolazakTip: "Anreisetag — frei für Abreise",
  slobodnoTip: "Frei",
  prethodni: "Vorheriger Monat",
  sljedeci: "Nächster Monat",
  odabraniTermin: "Gewählter Zeitraum",
  noci: "Nächte",
  minBoravak: (n) => `Mindestaufenthalt: ${n} Nächte`,
  ukupno: "Gesamt",
  rezerviraj: "Buchen",
  nedovoljnoNoci: "Zu wenige Nächte",
  heroNaslov: "Wählen Sie Ihren Zeitraum",
  odaberiDolazak: "Wählen Sie den Anreisetag",
  odaberiOdlazak: "Wählen Sie jetzt den Abreisetag",
  dolazak: "Anreise",
  odlazak: "Abreise",
  ponisti: "Auswahl löschen",
  vasBoravak: "Ihr Aufenthalt",
};

const it: KalendarTekst = {
  eyebrow: "Malinska · Isola di Krk",
  naslov: "Disponibilità",
  uvod: "Scegli la struttura e l'unità e verifica le date libere per il tuo soggiorno.",
  natrag: "← Home",
  odabraniObjekt: "Struttura scelta",
  objekti: "Strutture",
  odaberiteObjekt: "Scegli la struttura",
  jedinice: "Unità",
  opis: {
    "House Art": "Casa privata per vacanze in famiglia",
    "Luxury Apartments Marty": "Appartamenti con piscina a Malinska",
    "Apartments Eva": "Tre appartamenti per una vacanza tranquilla in famiglia",
  },
  cijelaKuca: "Casa intera",
  apartman: "Appartamento",
  kapacitet: (o, d) => `Capacità: ${o}${d ? ` + ${d}` : ""} ospiti`,
  sobe: "Camere",
  kupaone: "Bagni",
  slobodno: "Libero",
  zauzeto: "Occupato",
  izvanSezone: "Fuori stagione",
  odabrano: "Selezionato",
  dolazakOdlazak: "Arrivo / partenza",
  odlazakTip: "Giorno di partenza — libero per un nuovo arrivo",
  dolazakTip: "Giorno di arrivo — libero per la partenza",
  slobodnoTip: "Libero",
  prethodni: "Mese precedente",
  sljedeci: "Mese successivo",
  odabraniTermin: "Date scelte",
  noci: "Notti",
  minBoravak: (n) => `soggiorno minimo: ${n} notti`,
  ukupno: "Totale",
  rezerviraj: "Prenota",
  nedovoljnoNoci: "Troppo poche notti",
  heroNaslov: "Scegli le tue date",
  odaberiDolazak: "Scegli il giorno di arrivo",
  odaberiOdlazak: "Ora scegli il giorno di partenza",
  dolazak: "Arrivo",
  odlazak: "Partenza",
  ponisti: "Cancella date",
  vasBoravak: "Il tuo soggiorno",
};

const hu: KalendarTekst = {
  eyebrow: "Malinska · Krk-sziget",
  naslov: "Szabad időpontok",
  uvod: "Válassza ki a szálláshelyet és az egységet, majd nézze meg a szabad időpontokat.",
  natrag: "← Főoldal",
  odabraniObjekt: "Kiválasztott szálláshely",
  objekti: "Szálláshelyek",
  odaberiteObjekt: "Válasszon szálláshelyet",
  jedinice: "Egységek",
  opis: {
    "House Art": "Magánház családi nyaraláshoz",
    "Luxury Apartments Marty": "Medencés apartmanok Malinskában",
    "Apartments Eva": "Három apartman nyugodt családi nyaraláshoz",
  },
  cijelaKuca: "Az egész ház",
  apartman: "Apartman",
  kapacitet: (o, d) => `Férőhely: ${o}${d ? ` + ${d}` : ""} fő`,
  sobe: "Hálószobák",
  kupaone: "Fürdőszobák",
  slobodno: "Szabad",
  zauzeto: "Foglalt",
  izvanSezone: "Szezonon kívül",
  odabrano: "Kiválasztva",
  dolazakOdlazak: "Érkezés / távozás",
  odlazakTip: "Távozás napja — új érkezéshez szabad",
  dolazakTip: "Érkezés napja — távozáshoz szabad",
  slobodnoTip: "Szabad",
  prethodni: "Előző hónap",
  sljedeci: "Következő hónap",
  odabraniTermin: "Kiválasztott időszak",
  noci: "Éjszakák",
  minBoravak: (n) => `minimális tartózkodás: ${n} éj`,
  ukupno: "Összesen",
  rezerviraj: "Foglalás",
  nedovoljnoNoci: "Túl kevés éjszaka",
  heroNaslov: "Válassza ki időpontját",
  odaberiDolazak: "Válassza ki az érkezés napját",
  odaberiOdlazak: "Most válassza ki a távozás napját",
  dolazak: "Érkezés",
  odlazak: "Távozás",
  ponisti: "Kijelölés törlése",
  vasBoravak: "Az Ön tartózkodása",
};

const pl: KalendarTekst = {
  eyebrow: "Malinska · Wyspa Krk",
  naslov: "Dostępność",
  uvod: "Wybierz obiekt i jednostkę, a następnie sprawdź wolne terminy pobytu.",
  natrag: "← Strona główna",
  odabraniObjekt: "Wybrany obiekt",
  objekti: "Obiekty",
  odaberiteObjekt: "Wybierz obiekt",
  jedinice: "Jednostki",
  opis: {
    "House Art": "Prywatny dom na rodzinny wypoczynek",
    "Luxury Apartments Marty": "Apartamenty z basenem w Malinskiej",
    "Apartments Eva": "Trzy apartamenty na spokojny rodzinny wypoczynek",
  },
  cijelaKuca: "Cały dom",
  apartman: "Apartament",
  kapacitet: (o, d) => `Pojemność: ${o}${d ? ` + ${d}` : ""} os.`,
  sobe: "Sypialnie",
  kupaone: "Łazienki",
  slobodno: "Wolne",
  zauzeto: "Zajęte",
  izvanSezone: "Poza sezonem",
  odabrano: "Wybrane",
  dolazakOdlazak: "Przyjazd / wyjazd",
  odlazakTip: "Dzień wyjazdu — wolne dla nowego przyjazdu",
  dolazakTip: "Dzień przyjazdu — wolne dla wyjazdu",
  slobodnoTip: "Wolne",
  prethodni: "Poprzedni miesiąc",
  sljedeci: "Następny miesiąc",
  odabraniTermin: "Wybrany termin",
  noci: "Noce",
  minBoravak: (n) => `minimalny pobyt: ${n} nocy`,
  ukupno: "Łącznie",
  rezerviraj: "Rezerwuj",
  nedovoljnoNoci: "Za mało nocy",
  heroNaslov: "Wybierz swój termin",
  odaberiDolazak: "Wybierz dzień przyjazdu",
  odaberiOdlazak: "Teraz wybierz dzień wyjazdu",
  dolazak: "Przyjazd",
  odlazak: "Wyjazd",
  ponisti: "Wyczyść wybór",
  vasBoravak: "Twój pobyt",
};

const cs: KalendarTekst = {
  eyebrow: "Malinska · Ostrov Krk",
  naslov: "Dostupnost",
  uvod: "Vyberte objekt a jednotku a ověřte volné termíny pro váš pobyt.",
  natrag: "← Úvod",
  odabraniObjekt: "Vybraný objekt",
  objekti: "Objekty",
  odaberiteObjekt: "Vyberte objekt",
  jedinice: "Jednotky",
  opis: {
    "House Art": "Soukromý dům pro rodinnou dovolenou",
    "Luxury Apartments Marty": "Apartmány s bazénem v Malinske",
    "Apartments Eva": "Tři apartmány pro klidnou rodinnou dovolenou",
  },
  cijelaKuca: "Celý dům",
  apartman: "Apartmán",
  kapacitet: (o, d) => `Kapacita: ${o}${d ? ` + ${d}` : ""} osob`,
  sobe: "Ložnice",
  kupaone: "Koupelny",
  slobodno: "Volno",
  zauzeto: "Obsazeno",
  izvanSezone: "Mimo sezónu",
  odabrano: "Vybráno",
  dolazakOdlazak: "Příjezd / odjezd",
  odlazakTip: "Den odjezdu — volno pro nový příjezd",
  dolazakTip: "Den příjezdu — volno pro odjezd",
  slobodnoTip: "Volno",
  prethodni: "Předchozí měsíc",
  sljedeci: "Další měsíc",
  odabraniTermin: "Vybraný termín",
  noci: "Nocí",
  minBoravak: (n) => `minimální pobyt: ${n} nocí`,
  ukupno: "Celkem",
  rezerviraj: "Rezervovat",
  nedovoljnoNoci: "Příliš málo nocí",
  heroNaslov: "Vyberte si svůj termín",
  odaberiDolazak: "Vyberte den příjezdu",
  odaberiOdlazak: "Nyní vyberte den odjezdu",
  dolazak: "Příjezd",
  odlazak: "Odjezd",
  ponisti: "Zrušit výběr",
  vasBoravak: "Váš pobyt",
};

const sk: KalendarTekst = {
  eyebrow: "Malinska · Ostrov Krk",
  naslov: "Dostupnosť",
  uvod: "Vyberte objekt a jednotku a overte voľné termíny pre váš pobyt.",
  natrag: "← Úvod",
  odabraniObjekt: "Vybraný objekt",
  objekti: "Objekty",
  odaberiteObjekt: "Vyberte objekt",
  jedinice: "Jednotky",
  opis: {
    "House Art": "Súkromný dom na rodinnú dovolenku",
    "Luxury Apartments Marty": "Apartmány s bazénom v Malinske",
    "Apartments Eva": "Tri apartmány na pokojnú rodinnú dovolenku",
  },
  cijelaKuca: "Celý dom",
  apartman: "Apartmán",
  kapacitet: (o, d) => `Kapacita: ${o}${d ? ` + ${d}` : ""} osôb`,
  sobe: "Spálne",
  kupaone: "Kúpeľne",
  slobodno: "Voľné",
  zauzeto: "Obsadené",
  izvanSezone: "Mimo sezóny",
  odabrano: "Vybrané",
  dolazakOdlazak: "Príchod / odchod",
  odlazakTip: "Deň odchodu — voľné pre nový príchod",
  dolazakTip: "Deň príchodu — voľné pre odchod",
  slobodnoTip: "Voľné",
  prethodni: "Predchádzajúci mesiac",
  sljedeci: "Nasledujúci mesiac",
  odabraniTermin: "Vybraný termín",
  noci: "Nocí",
  minBoravak: (n) => `minimálny pobyt: ${n} nocí`,
  ukupno: "Spolu",
  rezerviraj: "Rezervovať",
  nedovoljnoNoci: "Príliš málo nocí",
  heroNaslov: "Vyberte si svoj termín",
  odaberiDolazak: "Vyberte deň príchodu",
  odaberiOdlazak: "Teraz vyberte deň odchodu",
  dolazak: "Príchod",
  odlazak: "Odchod",
  ponisti: "Zrušiť výber",
  vasBoravak: "Váš pobyt",
};

const TEKST: Record<Locale, KalendarTekst> = { hr, en, de, it, hu, pl, cs, sk };

export function kalendarTekst(locale: string): KalendarTekst {
  return TEKST[locale as Locale] ?? hr;
}
