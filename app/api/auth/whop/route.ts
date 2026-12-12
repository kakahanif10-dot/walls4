import { NextResponse } from "next/server";
import { authEnv } from "@/src/lib/env";

const CALLBACK = "https://www.nextwallstreet.com/api/auth/whop/callback";
function randomValue() { return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url"); }

export async function GET(request: Request) {
  if (new URL(request.url).hostname !== "www.nextwallstreet.com") return NextResponse.redirect(new URL("/api/auth/whop", "https://www.nextwallstreet.com"));
  const { clientId, clientSecret, sessionSecret } = authEnv();
  if (!clientId || !clientSecret || new TextEncoder().encode(sessionSecret).length < 32) return NextResponse.redirect(new URL("/login?error=config", request.url));
  const state = randomValue();
  const nonce = randomValue();
  const verifier = randomValue();
  const challenge = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))).toString("base64url");
  const url = new URL("https://api.whop.com/oauth/authorize");
  url.search = new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: CALLBACK, scope: "openid", state, nonce, code_challenge: challenge, code_challenge_method: "S256" }).toString();
  const response = NextResponse.redirect(url);
  const cookie = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/api/auth/whop", maxAge: 600 };
  response.cookies.set("whop_oauth_state", state, cookie);
  response.cookies.set("whop_oauth_verifier", verifier, cookie);
  return response;
}
