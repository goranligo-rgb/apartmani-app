// Unit-test čistih odluka check-in toka — BEZ mreže, BEZ baze.
// Pokretanje:  npx tsx lib/checkin-odluka.test.ts

import assert from "node:assert";
import {
  aktivnaSifra,
  jedinstvenaSifra,
  maskirajSifruUTekstu,
  prozorCheckinSms,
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

console.log(`\nSvi testovi prošli (${prosao}).`);
