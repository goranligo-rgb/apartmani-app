import { prisma } from "@/lib/prisma";
import { JAVNA_POLJA_OBJEKTA } from "@/lib/javna-polja";

// Javni endpoint: samo javna polja (bez OIB/IBAN i ostalih podataka za račun).
export async function GET() {
  const data = await prisma.objekt.findMany({
    select: JAVNA_POLJA_OBJEKTA,
    orderBy: { naziv: "asc" },
  });

  return Response.json(data);
}
