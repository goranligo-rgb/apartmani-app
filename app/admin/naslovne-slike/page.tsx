import { redirect } from "next/navigation";
import { adminSessionOk } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { K, dimenzijeSlika, osnovnaMjesta, ucitajIdjeve, type Mjesto } from "@/lib/naslovne-slike";
import NaslovneSlikeClient from "./naslovne-slike-client";

export const dynamic = "force-dynamic";

export default async function NaslovneSlikePage() {
  if (!(await adminSessionOk())) redirect("/admin/login");

  const [slikeRaw, jedinice, objekti, idjevi] = await Promise.all([
    prisma.slikaObjekta.findMany({
      where: { aktivna: true },
      select: {
        id: true,
        url: true,
        objekt: { select: { naziv: true } },
        jedinica: { select: { naziv: true, objekt: { select: { naziv: true } } } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.jedinica.findMany({
      where: { aktivna: true },
      select: { id: true, naziv: true, objekt: { select: { naziv: true } } },
      orderBy: [{ objekt: { naziv: "asc" } }, { sortOrder: "asc" }, { naziv: "asc" }],
    }),
    prisma.objekt.findMany({ select: { id: true, naziv: true } }),
    ucitajIdjeve(),
  ]);

  const dim = await dimenzijeSlika(slikeRaw.map((s) => s.url));

  const slike = slikeRaw.map((s) => ({
    id: s.id,
    url: s.url,
    objekt: s.objekt?.naziv ?? s.jedinica?.objekt.naziv ?? "",
    oznaka: s.jedinica?.naziv ?? s.objekt?.naziv ?? "Bez objekta",
    w: dim[s.url]?.w ?? null,
    h: dim[s.url]?.h ?? null,
  }));

  const mjesta: Mjesto[] = [
    ...osnovnaMjesta(),
    ...jedinice.map((j) => ({
      kljuc: K.jedinica(j.id),
      naziv: `Kalendar — ${j.naziv}`,
      opis: "Fotografija jedinice iznad kalendara i na sličici.",
      max: 1,
      vodoravno: true,
      hero: false,
      objekt: j.objekt.naziv as Mjesto["objekt"],
    })),
  ];

  return (
    <NaslovneSlikeClient
      mjesta={mjesta}
      slike={slike}
      odabrano={idjevi}
      objektIdPoNazivu={Object.fromEntries(objekti.map((o) => [o.naziv, o.id]))}
    />
  );
}
