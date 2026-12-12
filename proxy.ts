import { NextRequest, NextResponse } from "next/server";
import { readSession, refreshSession, signSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

const PUBLIC_PAGES = new Set(["/", "/login", "/pricing", "/disclaimer", "/about", "/privacy-policy", "/terms-of-service"]);
const PUBLIC_APIS = new Set(["/api/quotes", "/api/frontpage-intel", "/api/webhooks/whop"]);

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname.replace(/\/$/, "") || "/";
  if (PUBLIC_PAGES.has(pathname) || pathname.startsWith("/api/auth/") || PUBLIC_APIS.has(pathname) || pathname === "/api/whop/validate") return NextResponse.next();
  const isApi = pathname.startsWith("/api/");
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const original = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!original) {
    if (isApi) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const target = new URL("/login", request.url);
    if (!isDashboard) target.searchParams.set("returnTo", pathname);
    return NextResponse.redirect(target);
  }
  const session = await refreshSession(original);
  if (!isDashboard && !session.isMember) {
    if (isApi) return NextResponse.json({ error: "Active membership required." }, { status: 403 });
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  const response = NextResponse.next();
  response.cookies.set(SESSION_COOKIE, await signSession(session), sessionCookieOptions);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|css|js|map|woff2?|ttf)$).*)"],
};
