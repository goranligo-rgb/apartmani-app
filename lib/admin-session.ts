// Potpisana admin sesija (HMAC-SHA256 + istek). Bez next/headers importa da
// se može koristiti i u proxy.ts i u route handlerima / server komponentama.
//
// Token u cookieju: `${istekMs}.${nonce}.${potpisBase64url}`
// Potpis = HMAC(ADMIN_SESSION_SECRET, `${istekMs}.${nonce}`).
// Bez ADMIN_SESSION_SECRET (min. 32 znaka) sve sesije su nevažeće (fail-closed).

export const ADMIN_SESSION_COOKIE = "admin_session_v4";
export const ADMIN_SESSION_MAX_AGE_S = 60 * 60 * 24 * 7; // 7 dana

const enc = new TextEncoder();

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

export function adminSessionSecretOk(): boolean {
  return secret() !== null;
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (const b of arr) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array<ArrayBuffer> | null {
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const out = new Uint8Array(new ArrayBuffer(bin.length));
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function hmacKey(s: string) {
  return crypto.subtle.importKey(
    "raw",
    enc.encode(s),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createAdminSessionToken(): Promise<string | null> {
  const s = secret();
  if (!s) return null;

  const exp = Date.now() + ADMIN_SESSION_MAX_AGE_S * 1000;
  const nonce = toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
  const payload = `${exp}.${nonce}`;
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(s), enc.encode(payload));

  return `${payload}.${toBase64Url(sig)}`;
}

export async function verifyAdminSessionToken(
  token: string | undefined | null,
): Promise<boolean> {
  const s = secret();
  if (!s || !token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [expStr, nonce, sigStr] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;

  const sig = fromBase64Url(sigStr);
  if (!sig) return false;

  // subtle.verify radi usporedbu u konstantnom vremenu.
  return crypto.subtle.verify(
    "HMAC",
    await hmacKey(s),
    sig,
    enc.encode(`${expStr}.${nonce}`),
  );
}
