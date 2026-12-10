import { revalidatePath } from "next/cache";

// Stranice objekata su ISR (revalidate 3600). Nakon promjene slika
// (upload, dodjela, uređivanje, brisanje, redoslijed) osvježi ih odmah,
// za svih 8 jezika (route pattern + "page").
export function revalidateObjekti() {
  for (const slug of ["eva", "marty", "house-art"]) {
    revalidatePath(`/[locale]/objekti/${slug}`, "page");
  }
}
