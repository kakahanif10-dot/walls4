import { SignJWT, jwtVerify } from "jose";
import { authEnv } from "@/src/lib/env";
import { lookupMembership, lookupUserMembership } from "@/lib/whop-membership";

export const SESSION_COOKIE = "nws_session";
export const SESSION_AGE = 365 * 24 * 60 * 60;
const RECHECK_INTERVAL = 24 * 60 * 60 * 1000;

export type Session = {
  subject: string;
  method: "whop" | "license";
  isMember: boolean;
  checkedAt: number;
};

function signingKey() {
  const secret = authEnv().sessionSecret;
  if (new TextEncoder().encode(secret).length < 32) return null;
  return new TextEncoder().encode(secret);
}

export async function signSession(session: Session) {
  const key = signingKey();
  if (!key) throw new Error("SESSION_SECRET must be at least 32 bytes.");
  return new SignJWT({ method: session.method, isMember: session.isMember, checkedAt: session.checkedAt })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(session.subject)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_AGE}s`)
    .sign(key);
}

export async function readSession(token?: string): Promise<Session | null> {
  const key = signingKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 256 ||
      (payload.method !== "whop" && payload.method !== "license") ||
      typeof payload.isMember !== "boolean" || typeof payload.checkedAt !== "number" ||
      !Number.isFinite(payload.checkedAt) || payload.checkedAt < 0 || payload.checkedAt > Date.now() + 60000) return null;
    return { subject: payload.sub, method: payload.method, isMember: payload.isMember, checkedAt: payload.checkedAt };
  } catch {
    return null;
  }
}

export async function refreshSession(session: Session): Promise<Session> {
  if (Date.now() - session.checkedAt < RECHECK_INTERVAL) return session;
  try {
    const isMember = session.method === "license"
      ? await lookupMembership(session.subject)
      : await lookupUserMembership(session.subject);
    return { ...session, isMember, checkedAt: Date.now() };
  } catch {
    return { ...session, isMember: false, checkedAt: 0 };
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_AGE,
};
