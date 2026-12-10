"use server";

import { redirect } from "next/navigation";
import { odjaviZahvalu } from "@/lib/odjava-zahvala";

// JAVNA server akcija (bez admin sesije — gost nije prijavljen). Zaštita je
// HMAC potpis iz linka u mailu (lib/odjava-zahvala.ts); bez valjanog potpisa
// ne mijenja ništa.
export async function potvrdiOdjavuZahvale(formData: FormData) {
  const g = String(formData.get("g") || "");
  const s = String(formData.get("s") || "");
  const locale = String(formData.get("locale") || "hr");

  const ok = await odjaviZahvalu(g, s);

  const prefix = locale === "hr" ? "" : `/${locale}`;
  redirect(`${prefix}/odjava?${ok ? "gotovo=1" : "greska=1"}`);
}
