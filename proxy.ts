import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "./lib/admin-session";

const intlMiddleware = createMiddleware(routing);

// Samo pravi admin dashboard zahtijeva login — /kalendar i /posebne-prilike
// su javne stranice za goste i NE smiju zahtijevati login.
// Admin API rute (/api/admin/*) imaju vlastitu opt-in zaštitu kroz lib/admin-auth.ts.
const INTERNAL_PREFIXES = ["/admin"];

// Rute izvan app/[locale] koje NE smiju ići kroz next-intl (inače ih
// prepiše na /hr/... i vrate 404 — bilo tako od cc0024e, 2026-05-21).
// /placanje/[id] je link iz maila podsjetnika za ostatak (cron/ostatak).
const NON_LOCALIZED_PREFIXES = ["/placanje", "/jedinice"];

function hasPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isInternal(pathname: string) {
  return hasPrefix(pathname, INTERNAL_PREFIXES);
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/_next/") || pathname.includes(".")) {
    return NextResponse.next();
  }

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  if (isInternal(pathname)) {
    const session = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;

    if (!(await verifyAdminSessionToken(session))) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }

    return NextResponse.next();
  }

  if (hasPrefix(pathname, NON_LOCALIZED_PREFIXES)) {
    return NextResponse.next();
  }

  return intlMiddleware(req);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
