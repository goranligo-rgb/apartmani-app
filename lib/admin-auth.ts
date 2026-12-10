import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-session";

// Provjerava potpisani admin session cookie (lib/admin-session.ts) postavljen
// u app/api/admin/login/route.ts. Vraća true ako je admin autoriziran.
//
// Koristi se u admin API route-ovima i server actionima:
//   const ok = await adminSessionOk();
//   if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//
// proxy.ts štiti samo /admin/* UI stranice; /api/* rute i server actioni
// moraju same zvati ovaj helper.
export async function adminSessionOk(): Promise<boolean> {
  const c = await cookies();
  return verifyAdminSessionToken(c.get(ADMIN_SESSION_COOKIE)?.value);
}
