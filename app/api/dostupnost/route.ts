import { NextResponse } from "next/server";
import { dostupnostPoDanima } from "@/lib/dostupnost-dani";
import { jeObjektSlug } from "@/lib/pretraga";

// Javno: stanje dana (slobodno / zauzeto / izvan sezone) za date picker u
// pretrazi. Bez ikakvih podataka o gostima ili rezervacijama.
export async function GET(req: Request) {
  const objekt = new URL(req.url).searchParams.get("objekt") ?? undefined;
  const podaci = await dostupnostPoDanima(jeObjektSlug(objekt) ? objekt : undefined);
  return NextResponse.json(podaci, {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
