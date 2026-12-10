import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { adminSessionOk } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { K, osnovnaMjesta } from "@/lib/naslovne-slike";

// Sprema izbor slika za jedno mjesto: { kljuc, ids: [...] } (redoslijed = prikaz).
// Prazan niz briše postavku → stranica se vraća na dosadašnje ponašanje.
export async function POST(req: Request) {
  if (!(await adminSessionOk())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { kljuc?: unknown; ids?: unknown } | null;
  const kljuc = typeof body?.kljuc === "string" ? body.kljuc : "";
  const ids = Array.isArray(body?.ids) ? body.ids.filter((x): x is string => typeof x === "string") : null;
  if (!kljuc || !ids) return NextResponse.json({ error: "Neispravan zahtjev" }, { status: 400 });

  // Dopuštena mjesta: osnovna + po jedno za svaku postojeću jedinicu.
  let max = osnovnaMjesta().find((m) => m.kljuc === kljuc)?.max;
  if (max === undefined && kljuc.startsWith("slike.kalendar.jedinica.")) {
    const id = kljuc.slice("slike.kalendar.jedinica.".length);
    if (await prisma.jedinica.findUnique({ where: { id }, select: { id: true } })) max = 1;
    if (max !== undefined && kljuc !== K.jedinica(id)) max = undefined;
  }
  if (max === undefined) return NextResponse.json({ error: "Nepoznato mjesto" }, { status: 400 });

  const jedinstveni = [...new Set(ids)];
  if (jedinstveni.length > max) {
    return NextResponse.json({ error: `Najviše ${max} slika za ovo mjesto` }, { status: 400 });
  }
  const postoje = await prisma.slikaObjekta.count({ where: { id: { in: jedinstveni } } });
  if (postoje !== jedinstveni.length) {
    return NextResponse.json({ error: "Slika ne postoji" }, { status: 400 });
  }

  if (jedinstveni.length === 0) {
    await prisma.postavkaStranice.deleteMany({ where: { kljuc } });
  } else {
    await prisma.postavkaStranice.upsert({
      where: { kljuc },
      create: { kljuc, vrijednost: jedinstveni },
      update: { vrijednost: jedinstveni },
    });
  }

  // Sve javne stranice (početna, objekti, doživljaji, rezervacije, og:image u layoutu).
  revalidatePath("/[locale]", "layout");

  return NextResponse.json({ ok: true, ids: jedinstveni });
}
