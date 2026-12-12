import { NextRequest, NextResponse } from "next/server";
import { readSession, refreshSession, signSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { isSameOrigin } from "@/lib/request-origin";

export async function GET(request: NextRequest) {
  const current = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!current) return NextResponse.json({ authenticated: false, isMember: false }, { headers: { "Cache-Control": "no-store" } });
  const session = await refreshSession(current);
  const response = NextResponse.json({ authenticated: true, isMember: session.isMember }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SESSION_COOKIE, await signSession(session), sessionCookieOptions);
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return response;
}
