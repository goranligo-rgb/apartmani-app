// Smije li next/image optimizirati ovaj URL (vidi images.remotePatterns u
// next.config.ts)? Lokalne slike i javni Supabase storage — da. Za sve ostalo
// (npr. stari vanjski URL u bazi) koristi se `unoptimized`, inače bi
// next/image bacio grešku i srušio stranicu.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : null;

export function optimizabilnaSlika(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return true;

  try {
    const u = new URL(src);
    return (
      u.protocol === "https:" &&
      !!supabaseHost &&
      u.hostname === supabaseHost &&
      u.pathname.startsWith("/storage/v1/object/public/")
    );
  } catch {
    return false;
  }
}
