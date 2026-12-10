import { NextRequest, NextResponse } from "next/server";
import { odjaviZahvalu } from "@/lib/odjava-zahvala";

// One-click odjava (RFC 8058): mail klijent šalje POST na URL iz zaglavlja
// List-Unsubscribe s tijelom "List-Unsubscribe=One-Click". Samo POST — GET
// bi mogli "kliknuti" skeneri linkova u mailu.
export async function POST(req: NextRequest) {
  const g = req.nextUrl.searchParams.get("g") || "";
  const s = req.nextUrl.searchParams.get("s") || "";

  const ok = await odjaviZahvalu(g, s);
  if (!ok) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
