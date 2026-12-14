// Unit-test resolvera rezerviraniJezik i mapiranja država → jezik — BEZ mreže, BEZ baze.
// Pokretanje:  npx tsx lib/jezik.test.ts

import assert from "node:assert";
import { drzavaUJezik, normalizirajDrzavu, rezerviraniJezik } from "./jezik";

let prosao = 0;
function test(naziv: string, fn: () => void) {
  fn();
  prosao++;
  console.log(`  ✓ ${naziv}`);
}

console.log("rezerviraniJezik:");

test("at + 'hr' (zaglavljeni default) → de", () => {
  assert.equal(rezerviraniJezik({ jezik: "hr", drzava: "at" }), "de");
});

test("hr + 'hr' (pravi hrvatski gost) → hr", () => {
  assert.equal(rezerviraniJezik({ jezik: "hr", drzava: "hr" }), "hr");
});

test("null jezik + at → de (izvedi iz države)", () => {
  assert.equal(rezerviraniJezik({ jezik: null, drzava: "at" }), "de");
});

test("eksplicitni 'en' + at → en (NE gazi izbor)", () => {
  assert.equal(rezerviraniJezik({ jezik: "en", drzava: "at" }), "en");
});

test("null jezik + null drzava → en (terminalni fallback, D1)", () => {
  assert.equal(rezerviraniJezik({ jezik: null, drzava: null }), "en");
});

// Dodatni rubni slučajevi
test("prazna zemlja + 'hr' → hr (ne diramo; nepoznata zemlja)", () => {
  assert.equal(rezerviraniJezik({ jezik: "hr", drzava: "" }), "hr");
});

test("si + 'hr' → hr (regionalni bucket, ne diramo)", () => {
  assert.equal(rezerviraniJezik({ jezik: "hr", drzava: "si" }), "hr");
});

test("null gost → en", () => {
  assert.equal(rezerviraniJezik(null), "en");
});

// P32: nazivi država s dijakritikom
test("zaglavljeni hr + država s dijakritikom → jezik države", () => {
  assert.equal(rezerviraniJezik({ jezik: "hr", drzava: "Mađarska" }), "hu");
  assert.equal(rezerviraniJezik({ jezik: "hr", drzava: "Njemačka" }), "de");
  assert.equal(rezerviraniJezik({ jezik: "hr", drzava: "Slovačka" }), "sk");
});

test("eksplicitan jezik se ne gazi ni uz dijakritiku", () => {
  assert.equal(rezerviraniJezik({ jezik: "en", drzava: "Mađarska" }), "en");
  assert.equal(rezerviraniJezik({ jezik: "hr", drzava: "Hrvatska" }), "hr");
});

console.log("normalizirajDrzavu / drzavaUJezik:");

test("normalizacija skida dijakritiku, đ → dj", () => {
  assert.equal(normalizirajDrzavu("  Mađarska "), "madjarska");
  assert.equal(normalizirajDrzavu("Njemačka"), "njemacka");
  assert.equal(normalizirajDrzavu("ČEŠKA"), "ceska");
  assert.equal(normalizirajDrzavu("Švicarska"), "svicarska");
  assert.equal(normalizirajDrzavu("Bosna  i   Hercegovina"), "bosna i hercegovina");
});

test("nazivi s dijakritikom se prepoznaju", () => {
  assert.equal(drzavaUJezik("Mađarska"), "hu");
  assert.equal(drzavaUJezik("Njemačka"), "de");
  assert.equal(drzavaUJezik("Češka"), "cs");
  assert.equal(drzavaUJezik("Slovačka"), "sk");
  assert.equal(drzavaUJezik("Švicarska"), "de");
  assert.equal(drzavaUJezik("Španjolska"), "en");
  assert.equal(drzavaUJezik("Švedska"), "en");
  assert.equal(drzavaUJezik("Norveška"), "en");
  assert.equal(drzavaUJezik("Sjedinjene Američke Države"), "en");
});

test("postojeće vrijednosti rade kao prije", () => {
  assert.equal(drzavaUJezik("hu"), "hu");
  assert.equal(drzavaUJezik("DE"), "de");
  assert.equal(drzavaUJezik("madjarska"), "hu");
  assert.equal(drzavaUJezik("Hrvatska"), "hr");
  assert.equal(drzavaUJezik("Slovenija"), "hr");
  assert.equal(drzavaUJezik(""), null);
  assert.equal(drzavaUJezik(null), null);
  assert.equal(drzavaUJezik("Atlantida"), null);
});

console.log(`\n${prosao} testova prošlo ✅`);
