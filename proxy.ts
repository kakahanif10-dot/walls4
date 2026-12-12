import { NextRequest, NextResponse } from "next/server";
import { extractActiveWhopMembership, type WhopMembershipRecord } from "@/lib/whop-verification";
import { readWhopAccessToken, WHOP_ACCESS_COOKIE } from "@/lib/whop-access-token";

const PUBLIC_PATHS = new Set([
  "/",
  "/pricing",
  "/disclaimer",
  "/about",
  "/privacy-policy",
  "/terms-of-service",
]);

function redirectToPricing(request: NextRequest) {
  const target = new URL("/pricing", request.url);
  target.searchParams.set("returnTo", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  const response = NextResponse.redirect(target);
  response.cookies.delete(WHOP_ACCESS_COOKIE);
  return response;
}

export async function proxy(request: NextRequest) {
  const rawPathname = request.nextUrl.pathname;
  const pathname = rawPathname.length > 1 && rawPathname.endsWith("/")
    ? rawPathname.slice(0, -1)
    : rawPathname;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const apiKey = process.env.WHOP_API_KEY?.trim();
  const productId = process.env.WHOP_PRODUCT_ID?.trim();
  const membershipId = readWhopAccessToken(
    request.cookies.get(WHOP_ACCESS_COOKIE)?.value,
    apiKey,
  );
  if (!apiKey || !productId || !membershipId) return redirectToPricing(request);

  try {
    const response = await fetch(
      `https://api.whop.com/api/v1/memberships/${encodeURIComponent(membershipId)}`,
      {
        headers: { Authorization: `Bearer ${apiKey}`, "Api-Version-Date": "2026-12-09-3" },
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!response.ok) return redirectToPricing(request);

    const record = (await response.json()) as WhopMembershipRecord;
    const verified = extractActiveWhopMembership([record], { membershipId, productId });
    if (!verified.verified) return redirectToPricing(request);
    return NextResponse.next();
  } catch {
    return redirectToPricing(request);
  }
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|css|js|map|woff2?|ttf)$).*)"],
};
