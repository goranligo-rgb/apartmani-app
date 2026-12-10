import { prisma } from "@/lib/prisma";
import { JAVNA_POLJA_JEDINICE, JAVNA_POLJA_OBJEKTA } from "@/lib/javna-polja";

// Javni endpoint: samo javna polja (objekt bez OIB/IBAN i ostalih podataka za račun).
export async function GET() {
  const data = await prisma.jedinica.findMany({
    select: { ...JAVNA_POLJA_JEDINICE, objekt: { select: JAVNA_POLJA_OBJEKTA } },
    orderBy: { naziv: "asc" },
  });

  return Response.json(data);
}
