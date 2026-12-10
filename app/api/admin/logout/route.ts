import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin-session";

export async function GET(request: Request) {
  const response = NextResponse.redirect(
    new URL("/admin/login", request.url),
    { status: 303 }
  );

  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  // Stari nepotpisani cookie (prije v4) — počisti ga.
  response.cookies.set("admin_session_v3", "", { path: "/", maxAge: 0 });

  return response;
}