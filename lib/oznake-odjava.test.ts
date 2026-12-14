// Unit-test oznake odjave od zahvala — BEZ mreže, BEZ baze.
// Pokretanje:  npx tsx lib/oznake-odjava.test.ts

import assert from "node:assert";
import { imaOdjavuZahvale, zadrziOdjavuZahvale } from "./oznake-odjava";

let prosao = 0;
function test(naziv: string, fn: () => void) {
  fn();
  prosao++;
  console.log(`  ✓ ${naziv}`);
}

console.log("zadrziOdjavuZahvale");

test("odjavljen gost: spremanje forme zadržava BEZ_ZAHVALE", () => {
  assert.strictEqual(zadrziOdjavuZahvale("VIP", "VIP,BEZ_ZAHVALE"), "VIP,BEZ_ZAHVALE");
  assert.strictEqual(zadrziOdjavuZahvale("", "BEZ_ZAHVALE"), "BEZ_ZAHVALE");
});

test("neodjavljen gost: oznake s forme ostaju kakve jesu", () => {
  assert.strictEqual(zadrziOdjavuZahvale("VIP,SUPER_GOST", "VIP"), "VIP,SUPER_GOST");
  assert.strictEqual(zadrziOdjavuZahvale("", null), "");
});

test("bez duplikata ako forma već nosi BEZ_ZAHVALE", () => {
  assert.strictEqual(zadrziOdjavuZahvale("BEZ_ZAHVALE,VIP", "BEZ_ZAHVALE"), "BEZ_ZAHVALE,VIP");
});

test("imaOdjavuZahvale tolerira razmake", () => {
  assert.strictEqual(imaOdjavuZahvale(" VIP , BEZ_ZAHVALE "), true);
  assert.strictEqual(imaOdjavuZahvale("VIP"), false);
  assert.strictEqual(imaOdjavuZahvale(null), false);
});

console.log(`\nSvi testovi prošli (${prosao}).`);
