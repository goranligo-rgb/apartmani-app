import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminSessionOk } from "@/lib/admin-auth";
import { racunPdfSignedUrl } from "@/lib/racun-pdf";

// Admin link na PDF računa: kratkotrajni (60 s) potpisani URL iz privatnog
// bucketa "racuni", pa redirect. Link u adminu više ne izlaže trajni URL.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await adminSessionOk())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const racun = await prisma.racun.findUnique({
    where: { id },
    select: { pdfUrl: true },
  });

  const signed = await racunPdfSignedUrl(racun?.pdfUrl, 60);
  if (!signed) {
    return NextResponse.json({ error: "PDF računa nije dostupan." }, { status: 404 });
  }

  return NextResponse.redirect(signed, { status: 302 });
}
