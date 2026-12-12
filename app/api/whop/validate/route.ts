import { NextRequest, NextResponse } from "next/server";
import {
  extractActiveWhopMembership,
  validateWhopCredentialsInput,
  type WhopMembershipRecord,
} from "@/lib/whop-verification";
import { createWhopAccessToken, WHOP_ACCESS_COOKIE, WHOP_ACCESS_MAX_AGE } from "@/lib/whop-access-token";
import { getLifetimeCheckoutUrl } from "@/lib/whop-checkout-links";

const WHOP_API_VERSION_DATE = "2026-12-09-3";

function verifiedResponse(membershipId: string) {
  const response = NextResponse.json({
    success: true,
    unlocked: true,
    plan: "premium",
    membershipId,
    message: "Lifetime Premium membership verified with Whop.",
  });
  response.cookies.set(
    WHOP_ACCESS_COOKIE,
    createWhopAccessToken(membershipId, process.env.WHOP_API_KEY || ""),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: WHOP_ACCESS_MAX_AGE,
    },
  );
  return response;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const enteredKey = typeof body?.licenseKey === "string" ? body.licenseKey : "";
    const isMembershipId = enteredKey.trim().startsWith("mem_");
    const validation = validateWhopCredentialsInput({
      licenseKey: isMembershipId ? undefined : enteredKey,
      membershipId:
        typeof body?.membershipId === "string"
          ? body.membershipId
          : isMembershipId
            ? enteredKey
            : undefined,
      email: typeof body?.email === "string" ? body.email : undefined,
    });

    if (!validation.ok) {
      return NextResponse.json(
        { success: false, unlocked: false, error: validation.error },
        { status: 400 },
      );
    }

    const productId = process.env.WHOP_PRODUCT_ID?.trim();
    const apiKey = process.env.WHOP_API_KEY?.trim();
    if (!productId || !apiKey) {
      return NextResponse.json(
        { success: false, unlocked: false, error: "Whop verification is not configured on the server." },
        { status: 503 },
      );
    }

    const credentialId = validation.membershipId || validation.licenseKey;
    const whopResponse = await fetch(
      `https://api.whop.com/api/v1/memberships/${encodeURIComponent(credentialId)}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Api-Version-Date": WHOP_API_VERSION_DATE,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
      },
    );

    if (!whopResponse.ok) {
      return NextResponse.json(
        { success: false, unlocked: false, error: "Whop could not verify this license or membership. Access remains locked." },
        { status: 403 },
      );
    }

    const membership = (await whopResponse.json()) as WhopMembershipRecord;
    const candidate: WhopMembershipRecord =
      validation.licenseKey && !membership.license_key
        ? { ...membership, license_key: validation.licenseKey }
        : membership;
    const result = extractActiveWhopMembership([candidate], {
      licenseKey: validation.licenseKey,
      membershipId: validation.membershipId,
      productId,
    });

    if (!result.verified || !result.membershipId) {
      return NextResponse.json(
        { success: false, unlocked: false, error: result.reason || "This Whop membership is not active for the configured product." },
        { status: 403 },
      );
    }

    return verifiedResponse(result.membershipId);
  } catch {
    return NextResponse.json(
      { success: false, unlocked: false, error: "Whop verification failed. Please try again." },
      { status: 503 },
    );
  }
}

export async function DELETE() {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(WHOP_ACCESS_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function GET() {
  return NextResponse.json({
    configured: Boolean(process.env.WHOP_API_KEY?.trim() && process.env.WHOP_PRODUCT_ID?.trim()),
    checkoutConfigured: Boolean(getLifetimeCheckoutUrl()),
    tier: "Lifetime Premium",
  });
}
