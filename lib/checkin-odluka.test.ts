// Unit-test čistih odluka check-in toka — BEZ mreže, BEZ baze.
// Pokretanje:  npx tsx lib/checkin-odluka.test.ts

import assert from "node:assert";
import { aktivnaSifra, jedinstvenaSifra } from "./checkin-odluka";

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

console.log(`\nSvi testovi prošli (${prosao}).`);
