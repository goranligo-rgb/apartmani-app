// Fail-closed provjera Vercel cron poziva: `Authorization: Bearer ${CRON_SECRET}`.
// Bez CRON_SECRET na serveru vraća false (isto kao ostali /api/cron/* route-ovi).
export function cronAuthOk(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}
