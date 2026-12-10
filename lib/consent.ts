// Pristanak na kolačiće (cookie `ms_consent`, 12 mjeseci). Čita se i piše
// ISKLJUČIVO na klijentu (document.cookie) — server ga nikad ne čita, pa
// javne stranice ostaju statične.
//
// Za buduće analitičke/marketinške skripte:
//   if (imaPristanak("analitika")) { ...učitaj skriptu... }
//   window.addEventListener(CONSENT_PROMIJENJEN, () => { ... });

export const CONSENT_COOKIE = "ms_consent";
export const CONSENT_MAX_AGE_S = 60 * 60 * 24 * 365; // 12 mjeseci
export const CONSENT_VERZIJA = 1;

/** Event koji otvara traku s postavkama (npr. link "Postavke kolačića"). */
export const CONSENT_OTVORI = "ms-consent-otvori";
/** Event nakon spremanja odabira (detail = Pristanak). */
export const CONSENT_PROMIJENJEN = "ms-consent-promijenjen";

export type Pristanak = {
  v: number;
  analitika: boolean;
  marketing: boolean;
  /** ISO vrijeme davanja pristanka. */
  t: string;
};

export function procitajPristanak(): Pristanak | null {
  if (typeof document === "undefined") return null;

  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${CONSENT_COOKIE}=`))
    ?.slice(CONSENT_COOKIE.length + 1);

  if (!raw) return null;

  try {
    const p = JSON.parse(decodeURIComponent(raw)) as Partial<Pristanak>;
    if (p.v !== CONSENT_VERZIJA) return null;
    return {
      v: CONSENT_VERZIJA,
      analitika: p.analitika === true,
      marketing: p.marketing === true,
      t: String(p.t ?? ""),
    };
  } catch {
    return null;
  }
}

export function spremiPristanak(odabir: { analitika: boolean; marketing: boolean }): Pristanak {
  const p: Pristanak = {
    v: CONSENT_VERZIJA,
    analitika: odabir.analitika,
    marketing: odabir.marketing,
    t: new Date().toISOString(),
  };

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie =
    `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(p))}` +
    `; Max-Age=${CONSENT_MAX_AGE_S}; Path=/; SameSite=Lax${secure}`;

  window.dispatchEvent(new CustomEvent(CONSENT_PROMIJENJEN, { detail: p }));
  return p;
}

export function imaPristanak(kategorija: "analitika" | "marketing"): boolean {
  return procitajPristanak()?.[kategorija] === true;
}

export function otvoriPostavkeKolacica() {
  window.dispatchEvent(new Event(CONSENT_OTVORI));
}
