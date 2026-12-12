import { NextRequest, NextResponse } from "next/server";
import { authEnv } from "@/src/lib/env";
import { lookupUserMembership } from "@/lib/whop-membership";
import { signSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

const CALLBACK = "https://www.nextwallstreet.com/api/auth/whop/callback";

function destination(path: string) { return new URL(path, "https://www.nextwallstreet.com"); }
function clearOAuth(response: NextResponse) {
  for (const name of ["whop_oauth_state", "whop_oauth_verifier"]) response.cookies.set(name, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/api/auth/whop", maxAge: 0 });
  return response;
}

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state");
  const code = request.nextUrl.searchParams.get("code");
  const expected = request.cookies.get("whop_oauth_state")?.value;
  const verifier = request.cookies.get("whop_oauth_verifier")?.value;
  if (!state || !expected || state !== expected || !code || code.length > 2048 || !verifier) return clearOAuth(NextResponse.redirect(destination("/login?error=oauth")));
  try {
    const { clientId, clientSecret } = authEnv();
    if (!clientId || !clientSecret) throw new Error("Missing OAuth configuration");
    const tokenResponse = await fetch("https://api.whop.com/oauth/token", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ grant_type: "authorization_code", code, redirect_uri: CALLBACK, client_id: clientId, client_secret: clientSecret, code_verifier: verifier }),
      cache: "no-store", signal: AbortSignal.timeout(7000),
    });
    if (!tokenResponse.ok) throw new Error("Token exchange failed");
    const tokens = await tokenResponse.json();
    if (typeof tokens.access_token !== "string" || !tokens.access_token) throw new Error("Missing token");
    const infoResponse = await fetch("https://api.whop.com/oauth/userinfo", { headers: { Authorization: `Bearer ${tokens.access_token}` }, cache: "no-store", signal: AbortSignal.timeout(7000) });
    if (!infoResponse.ok) throw new Error("User lookup failed");
    const info = await infoResponse.json();
    const userId = typeof info.sub === "string" ? info.sub : typeof info.id === "string" ? info.id : "";
    if (!userId || userId.length > 256) throw new Error("Missing user ID");
    let isMember = false;
    let checkedAt = 0;
    try { isMember = await lookupUserMembership(userId); checkedAt = Date.now(); } catch { /* Membership stays locked until verification succeeds. */ }
    const token = await signSession({ subject: userId, method: "whop", isMember, checkedAt });
    const response = clearOAuth(NextResponse.redirect(destination("/dashboard")));
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch {
    return clearOAuth(NextResponse.redirect(destination("/login?error=oauth")));
  }
}
