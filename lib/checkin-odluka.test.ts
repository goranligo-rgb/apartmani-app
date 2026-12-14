// Unit-test čistih odluka check-in toka — BEZ mreže, BEZ baze.
// Pokretanje:  npx tsx lib/checkin-odluka.test.ts

import assert from "node:assert";
import {
  aktivnaSifra,
  jedinstvenaSifra,
  jeTelefonOsoblja,
  maskirajSifruUTekstu,
  prozorCheckinSms,
  STATUSI_ZA_CHECKIN,
  telefonKljuc,
} from "./checkin-odluka";

let prosao = 0;
function test(naziv: string, fn: () => void) {
  fn();
  prosao++;
  console.log(`  ✓ ${naziv}`);
}

console.log("jedinstvenaSifra");

test("bez zapisa → NEMA_SIFRE", () => {
  assert.deepStrictEqual(jedinstvenaSifra([]), { ok: false, razlog: "NEMA_SIFRE" });
});

test("jedna brava → njena šifra", () => {
  assert.deepStrictEqual(jedinstvenaSifra([{ sifra: "1234", status: "POSLANO" }]), {
    ok: true,
    sifra: "1234",
  });
});

test("dvije brave, ista šifra → ta šifra", () => {
  assert.deepStrictEqual(
    jedinstvenaSifra([
      { sifra: "4321", status: "POSLANO" },
      { sifra: "4321", status: "POSLANO" },
    ]),
    { ok: true, sifra: "4321" }
  );
});

test("dvije brave, različite šifre → RAZLICITE_SIFRE", () => {
  assert.deepStrictEqual(
    jedinstvenaSifra([
      { sifra: "1111", status: "POSLANO" },
      { sifra: "2222", status: "POSLANO" },
    ]),
    { ok: false, razlog: "RAZLICITE_SIFRE" }
  );
});

test("razmaci se ignoriraju", () => {
  assert.deepStrictEqual(
    jedinstvenaSifra([
      { sifra: " 5555", status: "POSLANO" },
      { sifra: "5555 ", status: "POSLANO" },
    ]),
    { ok: true, sifra: "5555" }
  );
});

console.log("aktivnaSifra");

test("bez zapisa → NEMA_SIFRE", () => {
  assert.deepStrictEqual(aktivnaSifra([]), { ok: false, razlog: "NEMA_SIFRE" });
});

test("sve POSLANO, ista šifra → ok", () => {
  assert.deepStrictEqual(
    aktivnaSifra([
      { sifra: "1234", status: "POSLANO" },
      { sifra: "1234", status: "POSLANO" },
    ]),
    { ok: true, sifra: "1234" }
  );
});

test("jedna brava GRESKA → NIJE_NA_BRAVI", () => {
  assert.deepStrictEqual(
    aktivnaSifra([
      { sifra: "1234", status: "POSLANO" },
      { sifra: "1234", status: "GRESKA" },
    ]),
    { ok: false, razlog: "NIJE_NA_BRAVI" }
  );
});

test("CEKA → NIJE_NA_BRAVI", () => {
  assert.deepStrictEqual(aktivnaSifra([{ sifra: "1234", status: "CEKA" }]), {
    ok: false,
    razlog: "NIJE_NA_BRAVI",
  });
});

test("sve POSLANO, različite šifre → RAZLICITE_SIFRE", () => {
  assert.deepStrictEqual(
    aktivnaSifra([
      { sifra: "1111", status: "POSLANO" },
      { sifra: "2222", status: "POSLANO" },
    ]),
    { ok: false, razlog: "RAZLICITE_SIFRE" }
  );
});

console.log("prozorCheckinSms");

const danas = new Date(Date.UTC(2026, 6, 1)); // 2026-07-01 00:00 UTC (Zagreb "danas")
const uProzoru = (datumOd: Date, n = 3) => {
  const p = prozorCheckinSms(danas, n);
  return datumOd >= p.od && datumOd < p.doIskljucivo;
};
const podne = (d: number) => new Date(Date.UTC(2026, 6, d, 12)); // konvencija u bazi
const ponoc = (d: number) => new Date(Date.UTC(2026, 6, d, 0)); // Excel import

test("dolazak danas je u prozoru (retry do dana dolaska)", () => {
  assert.strictEqual(uProzoru(podne(1)), true);
  assert.strictEqual(uProzoru(ponoc(1)), true);
});

test("dolazak za 3 dana je u prozoru (prvi pokušaj kao do sada)", () => {
  assert.strictEqual(uProzoru(podne(4)), true);
  assert.strictEqual(uProzoru(ponoc(4)), true);
});

test("dolazak za 4 dana NIJE u prozoru", () => {
  assert.strictEqual(uProzoru(podne(5)), false);
  assert.strictEqual(uProzoru(ponoc(5)), false);
});

test("jučerašnji i prošli dolasci NIKAD nisu u prozoru", () => {
  assert.strictEqual(uProzoru(new Date(Date.UTC(2026, 5, 30, 12))), false);
  assert.strictEqual(uProzoru(new Date(Date.UTC(2026, 0, 15, 12))), false);
});

test("danaPrije = 0 → samo današnji dolasci", () => {
  assert.strictEqual(uProzoru(podne(1), 0), true);
  assert.strictEqual(uProzoru(podne(2), 0), false);
});

test("neispravan danaPrije → fallback 3", () => {
  assert.strictEqual(uProzoru(podne(4), NaN), true);
  assert.strictEqual(uProzoru(podne(5), -1), false);
});

console.log("maskirajSifruUTekstu");

test("šifra u SMS tekstu se maskira", () => {
  assert.strictEqual(
    maskirajSifruUTekstu("Sifra: *1234# za ulaz"),
    "Sifra: *••••# za ulaz"
  );
  assert.strictEqual(maskirajSifruUTekstu("bez sifre"), "bez sifre");
});

console.log("filter za check-in (P5)");

test("statusi: samo potvrđene/plaćene rezervacije", () => {
  assert.deepStrictEqual(
    [...STATUSI_ZA_CHECKIN].sort(),
    ["CEKA_OSTATAK", "PLACENO", "POTVRDENO", "REZERVIRANO"]
  );
  for (const s of ["UPIT", "CEKA_POTVRDU", "CEKA_AKONTACIJU", "OTKAZANO", "OBRISANO", "ZAVRSENO"]) {
    assert.strictEqual((STATUSI_ZA_CHECKIN as readonly string[]).includes(s), false, s);
  }
});

test("telefonKljuc: zadnjih 8 znamenki, neovisno o formatu", () => {
  assert.strictEqual(telefonKljuc("+385 91 234 5678"), "12345678");
  assert.strictEqual(telefonKljuc("091/234-5678"), "12345678");
  assert.strictEqual(telefonKljuc("00385912345678"), "12345678");
  assert.strictEqual(telefonKljuc("1234"), null);
  assert.strictEqual(telefonKljuc(null), null);
});

const osoblje = [
  { telefon: "+385 91 111 2222", tip: "VLASNIK" },
  { telefon: "+385 98 333 4444", tip: "CISTACICA" },
  { telefon: "+385 95 555 6666", tip: "SERVIS" },
  { telefon: "+385 92 777 8888", tip: "GOST" },
  { telefon: "+385 99 999 0000", tip: "OSTALO" },
];

test("vlasnik / čistačica / servis → preskoči", () => {
  assert.strictEqual(jeTelefonOsoblja("0911112222", osoblje), true);
  assert.strictEqual(jeTelefonOsoblja("+385983334444", osoblje), true);
  assert.strictEqual(jeTelefonOsoblja("095 555 6666", osoblje), true);
});

test("GOST / OSTALO / nepoznat broj → ne preskači", () => {
  assert.strictEqual(jeTelefonOsoblja("0927778888", osoblje), false);
  assert.strictEqual(jeTelefonOsoblja("0999990000", osoblje), false);
  assert.strictEqual(jeTelefonOsoblja("+49 170 1234567", osoblje), false);
  assert.strictEqual(jeTelefonOsoblja(null, osoblje), false);
  assert.strictEqual(jeTelefonOsoblja("123", osoblje), false);
});

test("osoba bez telefona se ignorira", () => {
  assert.strictEqual(jeTelefonOsoblja("0911112222", [{ telefon: null, tip: "VLASNIK" }]), false);
});

console.log(`\nSvi testovi prošli (${prosao}).`);
