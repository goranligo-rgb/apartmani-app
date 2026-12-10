// Polja koja javni API smije vratiti. Podaci za račun (OIB, IBAN, adresa,
// email, telefon izdavatelja), interne napomene i postavke popusta se NE vraćaju.
export const JAVNA_POLJA_OBJEKTA = {
  id: true,
  naziv: true,
  opis: true,
  mjesto: true,
  imaBazen: true,
  aktivan: true,
  sortOrder: true,
} as const;

export const JAVNA_POLJA_JEDINICE = {
  id: true,
  objektId: true,
  naziv: true,
  vrsta: true,
  osnovniKapacitet: true,
  dodatniKapacitet: true,
  ukupniKapacitet: true,
  brojKupaona: true,
  brojSpavacihSoba: true,
  imaSpavanjeUDnevnom: true,
  aktivna: true,
  sortOrder: true,
} as const;
