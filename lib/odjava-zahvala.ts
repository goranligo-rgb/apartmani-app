import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

// Odjava od maila/SMS-a zahvale (poklon-bon nakon boravka; GDPR 6/1/f —
// gost se može usprotiviti u bilo kojem trenutku).
//
// Bez promjene sheme: odjava se bilježi kao oznaka BEZ_ZAHVALE u Gost.oznake
// (popis odvojen zarezima, isto polje koje admin vidi na /admin/gosti).
// Link nosi gostId + HMAC potpis, pa se tuđi gost ne može odjaviti
// pogađanjem ID-a. Ključ: ODJAVA_SECRET (min. 32 znaka); ako nije postavljen,
// ADMIN_SESSION_SECRET. Provjera prihvaća potpis BILO KOJIM od ta dva ključa,
// pa linkovi iz već poslanih mailova (potpisani admin ključem) i dalje rade
// nakon što se ODJAVA_SECRET doda.

export const OZNAKA_BEZ_ZAHVALE = "BEZ_ZAHVALE";

function parseOznake(oznake?: string | null): string[] {
  return String(oznake || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

export function imaOdjavuZahvale(oznake?: string | null): boolean {
  return parseOznake(oznake).includes(OZNAKA_BEZ_ZAHVALE);
}

function valjan(secret: string | undefined): secret is string {
  return !!secret && secret.length >= 32;
}

// Ključevi za provjeru: prvi je onaj kojim se potpisuje.
function kljucevi(): string[] {
  const k = [process.env.ODJAVA_SECRET, process.env.ADMIN_SESSION_SECRET].filter(valjan);
  if (k.length === 0) {
    throw new Error("Ni ODJAVA_SECRET ni ADMIN_SESSION_SECRET nije postavljen (min. 32 znaka).");
  }
  return k;
}

function potpis(secret: string, gostId: string): string {
  return createHmac("sha256", secret)
    .update(`odjava-zahvala:${gostId}`)
    .digest("base64url")
    .slice(0, 32);
}

export function potpisOdjave(gostId: string): string {
  return potpis(kljucevi()[0], gostId);
}

export function provjeriPotpisOdjave(gostId: string, potpisIzLinka: string): boolean {
  if (!gostId || !potpisIzLinka) return false;
  let k: string[];
  try {
    k = kljucevi();
  } catch {
    return false;
  }
  const b = Buffer.from(potpisIzLinka);
  return k.some((secret) => {
    const a = Buffer.from(potpis(secret, gostId));
    return a.length === b.length && timingSafeEqual(a, b);
  });
}

// Link na stranicu odjave (/[locale]/odjava). hr bez prefiksa (as-needed).
export function odjavaUrl(appUrl: string, jezik: string, gostId: string): string {
  const base = (appUrl || "").replace(/\/$/, "");
  const prefix = jezik === "hr" ? "" : `/${jezik}`;
  const q = new URLSearchParams({ g: gostId, s: potpisOdjave(gostId) });
  return `${base}${prefix}/odjava?${q.toString()}`;
}

// One-click URL za List-Unsubscribe zaglavlje (RFC 8058, POST).
export function odjavaOneClickUrl(appUrl: string, gostId: string): string {
  const base = (appUrl || "").replace(/\/$/, "");
  const q = new URLSearchParams({ g: gostId, s: potpisOdjave(gostId) });
  return `${base}/api/odjava-zahvala?${q.toString()}`;
}

// Idempotentno doda oznaku BEZ_ZAHVALE. Vraća false ako potpis ne valja ili
// gost ne postoji.
export async function odjaviZahvalu(gostId: string, potpisIzLinka: string): Promise<boolean> {
  if (!provjeriPotpisOdjave(gostId, potpisIzLinka)) return false;

  const gost = await prisma.gost.findUnique({
    where: { id: gostId },
    select: { oznake: true },
  });
  if (!gost) return false;
  if (imaOdjavuZahvale(gost.oznake)) return true;

  const oznake = [...parseOznake(gost.oznake), OZNAKA_BEZ_ZAHVALE].join(",");
  await prisma.gost.update({ where: { id: gostId }, data: { oznake } });
  return true;
}
