import { NextRequest, NextResponse } from "next/server";
import { verifyLicense } from "@/lib/whop-membership";
import { signSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { isSameOrigin } from "@/lib/request-origin";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(request.headers.get("content-length") || 0) > 2048) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  const text = await request.text();
  if (text.length > 2048) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(text); } catch { body = null; }
  const key = body && typeof body === "object" && "licenseKey" in body && typeof body.licenseKey === "string" ? body.licenseKey.trim() : "";
  if (!key || key.length > 256 || key.startsWith("mem_") || /[\s/\\]/.test(key)) {
    return NextResponse.json({ error: "Enter a valid Whop license key, not a membership ID." }, { status: 400 });
  }
  try {
    const membershipId = await verifyLicense(key);
    if (!membershipId) return NextResponse.json({ error: "This license key is not active for this product." }, { status: 403 });
    const token = await signSession({ subject: membershipId, method: "license", isMember: true, checkedAt: Date.now() });
    const response = NextResponse.json({ success: true });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch {
    return NextResponse.json({ error: "Verification is temporarily unavailable. Please try again." }, { status: 503 });
  }
}
