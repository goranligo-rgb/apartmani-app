import { createClient } from "@supabase/supabase-js";

// PDF računi žive u PRIVATNOM Supabase bucketu "racuni". Racun.pdfUrl i dalje
// čuva isti format kao prije (…/storage/v1/object/public/racuni/<path>), ali se
// koristi samo kao identifikator — nikad kao link. Za čitanje se koristi
// service key (preuzmiRacunPdf), a za linkove kratkotrajni potpisani URL
// (racunPdfSignedUrl). Shema baze se ne mijenja.

export const RACUNI_BUCKET = "racuni";

function supabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

// Iz Racun.pdfUrl izvuci putanju unutar bucketa. Podržava javni URL,
// potpisani URL i golu putanju ("racuni/x.pdf" ili "x.pdf").
export function racunPdfPath(pdfUrl?: string | null): string | null {
  if (!pdfUrl) return null;

  const m = pdfUrl.match(
    /\/storage\/v1\/object\/(?:public|sign|authenticated)\/racuni\/([^?#]+)/,
  );
  if (m) return decodeURIComponent(m[1]);

  if (!pdfUrl.startsWith("http") && !pdfUrl.startsWith("/")) {
    return pdfUrl.replace(/^racuni\//, "");
  }

  return null;
}

export async function racunPdfSignedUrl(
  pdfUrl: string | null | undefined,
  expiresInS: number,
): Promise<string | null> {
  const path = racunPdfPath(pdfUrl);
  if (!path) return null;

  const { data, error } = await supabase()
    .storage.from(RACUNI_BUCKET)
    .createSignedUrl(path, expiresInS);

  if (error || !data?.signedUrl) {
    console.error("RACUN PDF: potpisani URL nije kreiran", path, error);
    return null;
  }

  return data.signedUrl;
}

export async function preuzmiRacunPdf(pdfUrl: string | null | undefined): Promise<Buffer> {
  const path = racunPdfPath(pdfUrl);
  if (!path) throw new Error(`Nepoznata putanja PDF računa: ${pdfUrl}`);

  const { data, error } = await supabase().storage.from(RACUNI_BUCKET).download(path);

  if (error || !data) {
    throw new Error(`PDF račun nije moguće preuzeti (${path}): ${error?.message ?? "nema podataka"}`);
  }

  return Buffer.from(await data.arrayBuffer());
}
