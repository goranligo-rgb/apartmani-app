"use server";

import { adminSessionOk } from "@/lib/admin-auth";
import { revalidateObjekti } from "@/lib/revalidate-objekti";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export async function spremiOpremuJedinice(formData: FormData) {
  // Eksplicitni guard (osim proxyja) — server action je javno dohvatljiv POST.
  if (!(await adminSessionOk())) redirect("/admin/login");

  const jedinicaId = String(formData.get("jedinicaId") || "");

  if (!jedinicaId) {
    throw new Error("Nedostaje jedinica.");
  }

  const opremaIds = formData.getAll("opremaIds").map(String);
  const uniqueOpremaIds = Array.from(new Set(opremaIds));

  await prisma.jedinicaOprema.deleteMany({
    where: {
      jedinicaId,
    },
  });

  if (uniqueOpremaIds.length > 0) {
    await prisma.jedinicaOprema.createMany({
      data: uniqueOpremaIds.map((opremaId) => ({
        jedinicaId,
        opremaId,
      })),
    });
  }

  // Oprema se prikazuje na (ISR) stranicama objekata.
  revalidateObjekti();

  redirect(`/admin/jedinice/oprema?jedinicaId=${jedinicaId}&saved=1`);
}