import { Resend } from "resend";

// Jedinstveno slanje preko Resend SDK-a s provjerom odgovora.
// Resend SDK NE baca na grešku nego vraća { data, error } — bez provjere bi
// se u EmailLog upisivalo POSLANO i kad mail nije otišao. Ova funkcija
// nikad ne baca: vraća { ok:false, greska } i za grešku API-ja i za iznimku
// (mreža, nedostaje ključ …), pa pozivatelj u log upisuje GRESKA s porukom.

let klijent: Resend | null = null;
function resend(): Resend {
  klijent ??= new Resend(process.env.RESEND_API_KEY);
  return klijent;
}

export type ResendPoruka = Parameters<Resend["emails"]["send"]>[0];

export type ResendRezultat =
  | { ok: true; id: string | null }
  | { ok: false; greska: string };

export async function posaljiResend(poruka: ResendPoruka): Promise<ResendRezultat> {
  try {
    const { data, error } = await resend().emails.send(poruka);
    if (error) {
      const greska = (error.message || JSON.stringify(error)).slice(0, 500);
      console.error("[resend] greska:", greska);
      return { ok: false, greska };
    }
    return { ok: true, id: data?.id ?? null };
  } catch (err) {
    const greska = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    console.error("[resend] iznimka:", greska);
    return { ok: false, greska };
  }
}
