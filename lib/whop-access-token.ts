import { createHmac, timingSafeEqual } from "node:crypto";

export const WHOP_ACCESS_COOKIE = "nws_whop_access";
export const WHOP_ACCESS_MAX_AGE = 60 * 60 * 24 * 7;

interface WhopAccessClaims {
  membershipId: string;
  expiresAt: number;
}

function sign(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function createWhopAccessToken(
  membershipId: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): string {
  if (!membershipId.trim() || !secret.trim()) throw new Error("Whop access signing is not configured.");
  const payload = Buffer.from(JSON.stringify({
    membershipId: membershipId.trim(),
    expiresAt: nowSeconds + WHOP_ACCESS_MAX_AGE,
  } satisfies WhopAccessClaims)).toString("base64url");
  return `${payload}.${sign(payload, secret.trim()).toString("base64url")}`;
}

export function readWhopAccessToken(
  token: string | undefined,
  secret: string | undefined,
  nowSeconds = Math.floor(Date.now() / 1000),
): string | null {
  if (!token || !secret?.trim()) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  let supplied: Buffer;
  try {
    supplied = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  const expected = sign(payload, secret.trim());
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<WhopAccessClaims>;
    if (
      typeof claims.membershipId !== "string" ||
      !claims.membershipId.trim() ||
      typeof claims.expiresAt !== "number" ||
      !Number.isSafeInteger(claims.expiresAt) ||
      claims.expiresAt <= nowSeconds
    ) {
      return null;
    }
    return claims.membershipId;
  } catch {
    return null;
  }
}
