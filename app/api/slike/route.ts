import { NextResponse } from "next/server";
import { adminSessionOk } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await adminSessionOk())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slike = await prisma.slikaObjekta.findMany({
    include: {
      objekt: true,
      jedinica: {
        include: {
          objekt: true,
        },
      },
    },
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "desc" },
    ],
  });

  return Response.json(slike);
}