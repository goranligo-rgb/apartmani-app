// Unit-test mapiranja država → jezik — BEZ mreže, BEZ baze.
// Pokretanje:  npx tsx lib/jezik.test.ts

import assert from "node:assert";
import { drzavaUJezik, normalizirajDrzavu, rezerviraniJezik } from "./jezik";

let prosao = 0;
function test(naziv: string, fn: () => void) {
  fn();
  prosao++;
  console.log(`  ✓ ${naziv}`);
}

console.log("normalizirajDrzavu / drzavaUJezik");

test("normalizacija skida dijakritiku, đ → dj", () => {
  assert.strictEqual(normalizirajDrzavu("  Mađarska "), "madjarska");
  assert.strictEqual(normalizirajDrzavu("Njemačka"), "njemacka");
  assert.strictEqual(normalizirajDrzavu("ČEŠKA"), "ceska");
  assert.strictEqual(normalizirajDrzavu("Švicarska"), "svicarska");
  assert.strictEqual(normalizirajDrzavu("Bosna  i   Hercegovina"), "bosna i hercegovina");
});

test("nazivi s dijakritikom se prepoznaju", () => {
  assert.strictEqual(drzavaUJezik("Mađarska"), "hu");
  assert.strictEqual(drzavaUJezik("Njemačka"), "de");
  assert.strictEqual(drzavaUJezik("Češka"), "cs");
  assert.strictEqual(drzavaUJezik("Slovačka"), "sk");
  assert.strictEqual(drzavaUJezik("Švicarska"), "de");
  assert.strictEqual(drzavaUJezik("Španjolska"), "en");
  assert.strictEqual(drzavaUJezik("Švedska"), "en");
  assert.strictEqual(drzavaUJezik("Norveška"), "en");
  assert.strictEqual(drzavaUJezik("Sjedinjene Američke Države"), "en");
});

test("postojeće vrijednosti rade kao prije", () => {
  assert.strictEqual(drzavaUJezik("hu"), "hu");
  assert.strictEqual(drzavaUJezik("DE"), "de");
  assert.strictEqual(drzavaUJezik("madjarska"), "hu");
  assert.strictEqual(drzavaUJezik("Hrvatska"), "hr");
  assert.strictEqual(drzavaUJezik("Slovenija"), "hr");
  assert.strictEqual(drzavaUJezik(""), null);
  assert.strictEqual(drzavaUJezik(null), null);
  assert.strictEqual(drzavaUJezik("Atlantida"), null);
});

console.log("rezerviraniJezik");

test("zaglavljeni hr + država s dijakritikom → jezik države", () => {
  assert.strictEqual(rezerviraniJezik({ jezik: "hr", drzava: "Mađarska" }), "hu");
  assert.strictEqual(rezerviraniJezik({ jezik: "hr", drzava: "Njemačka" }), "de");
  assert.strictEqual(rezerviraniJezik({ jezik: "hr", drzava: "Slovačka" }), "sk");
});

test("eksplicitan jezik se ne gazi", () => {
  assert.strictEqual(rezerviraniJezik({ jezik: "en", drzava: "Mađarska" }), "en");
  assert.strictEqual(rezerviraniJezik({ jezik: "hr", drzava: "Hrvatska" }), "hr");
});

console.log(`\nSvi testovi prošli (${prosao}).`);
