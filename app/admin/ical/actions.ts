"use server";

import { adminSessionOk } from "@/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export async function spremiVanjskiKalendar(formData: FormData) {
  // Eksplicitni guard (osim proxyja) — server action je javno dohvatljiv POST.
  if (!(await adminSessionOk())) redirect("/admin/login");

  const jedinicaId = String(formData.get("jedinicaId") || "");
  const naziv = String(formData.get("naziv") || "Booking.com").trim();
  const icalUrl = String(formData.get("icalUrl") || "").trim();

  if (!jedinicaId || !icalUrl) {
    redirect("/admin/ical?error=1");
  }

  // Provjeri postoji li već Booking link za ovu jedinicu
  const postojeci = await prisma.vanjskiKalendar.findFirst({
    where: {
      jedinicaId,
      izvor: "BOOKING",
    },
  });

  // Ako već postoji, ne dozvoli duplikat — admin mora prvo obrisati stari
  if (postojeci) {
    redirect("/admin/ical?error=duplicate");
  }

  await prisma.vanjskiKalendar.create({
    data: {
      jedinicaId,
      naziv: naziv || "Booking.com",
      izvor: "BOOKING",
      icalUrl,
      aktivan: true,
    },
  });

  revalidatePath("/admin/ical");
  redirect("/admin/ical?saved=1");
}

export async function obrisiVanjskiKalendar(formData: FormData) {
  // Eksplicitni guard (osim proxyja) — server action je javno dohvatljiv POST.
  if (!(await adminSessionOk())) redirect("/admin/login");

  const kalendarId = String(formData.get("kalendarId") || "");

  if (!kalendarId) {
    redirect("/admin/ical?error=1");
  }

  await prisma.vanjskiKalendar.delete({
    where: { id: kalendarId },
  });

  revalidatePath("/admin/ical");
  redirect("/admin/ical?deleted=1");
}

export async function syncSveKalendare(formData: FormData) {
  // Eksplicitni guard (osim proxyja) — server action je javno dohvatljiv POST.
  if (!(await adminSessionOk())) redirect("/admin/login");

  const kalendarId = String(formData.get("kalendarId") || "");

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  // redirect() baca posebnu iznimku (NEXT_REDIRECT) → NE smije biti unutar
  // try/catch, inače catch "uhvati" i uspješan redirect pa sync uvijek
  // završi na ?error=1. Ishod se zato samo zabilježi, a redirect je na kraju.
  let uspjeh = false;
  try {
    const res = await fetch(`${baseUrl}/api/ical/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // /api/ical/sync je zaštićen CRON_SECRET-om (server→server poziv).
        Authorization: `Bearer ${process.env.CRON_SECRET ?? ""}`,
      },
      body: JSON.stringify({
        kalendarId: kalendarId || undefined,
      }),
      cache: "no-store",
    });

    if (res.ok) {
      uspjeh = true;
    } else {
      console.error("SYNC ERROR:", await res.text());
    }
  } catch (err) {
    console.error("SYNC EXCEPTION:", err);
  }

  if (!uspjeh) redirect("/admin/ical?error=1");

  revalidatePath("/admin/ical");
  redirect("/admin/ical?synced=1");
}
