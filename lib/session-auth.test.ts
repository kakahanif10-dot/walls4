import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { signSession, readSession, refreshSession } from "./session";
import { verifyLicense, lookupUserMembership } from "./whop-membership";
import { proxy } from "../proxy";
import { POST as verifyKey } from "../app/api/auth/verify-key/route";
import { GET as oauthCallback } from "../app/api/auth/whop/callback/route";

process.env.SESSION_SECRET = "test-session-secret-with-at-least-32-bytes";
process.env.WHOP_API_KEY = "test-api-key";
process.env.WHOP_PRODUCT_ID = "prod_example";
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

test("signed sessions reject modification and require a real signature", async () => {
  const token = await signSession({ subject: "user_example", method: "whop", isMember: false, checkedAt: Date.now() });
  assert.equal((await readSession(token))?.isMember, false);
  assert.equal(await readSession(`${token}x`), null);
  assert.equal(await readSession("not-a-jwt"), null);
});

test("license verification requires matching active product", async () => {
  globalThis.fetch = (async () => Response.json({ id: "mem_valid", status: "active", product: { id: "prod_example" } })) as typeof fetch;
  assert.equal(await verifyLicense("WHOP-VALID"), "mem_valid");
  globalThis.fetch = (async () => Response.json({ id: "mem_wrong", status: "active", product: { id: "prod_other" } })) as typeof fetch;
  assert.equal(await verifyLicense("WHOP-INVALID"), null);
  globalThis.fetch = (async () => Response.json({ id: "mem_cancelled", status: "canceled", product: { id: "prod_example" } })) as typeof fetch;
  assert.equal(await verifyLicense("WHOP-CANCELLED"), null);
});

test("Whop membership must belong to the signed-in user and configured product", async () => {
  globalThis.fetch = (async () => Response.json({ data: [{ user_id: "user_other", status: "active", product_id: "prod_example" }] })) as typeof fetch;
  assert.equal(await lookupUserMembership("user_example"), false);
  globalThis.fetch = (async () => Response.json({ data: [{ user_id: "user_example", status: "active", product_id: "prod_example" }] })) as typeof fetch;
  assert.equal(await lookupUserMembership("user_example"), true);
});

test("membership refresh fails closed when Whop is unavailable", async () => {
  globalThis.fetch = (async () => { throw new Error("offline"); }) as typeof fetch;
  const refreshed = await refreshSession({ subject: "mem_example", method: "license", isMember: true, checkedAt: 0 });
  assert.equal(refreshed.isMember, false);
});

test("dashboard requires login and premium APIs require membership", async () => {
  const anonymous = await proxy(new NextRequest("https://example.com/dashboard"));
  assert.equal(anonymous.status, 307);
  assert.equal(new URL(anonymous.headers.get("location")!).pathname, "/login");
  const token = await signSession({ subject: "user_example", method: "whop", isMember: false, checkedAt: Date.now() });
  const headers = { cookie: `nws_session=${token}` };
  const dashboard = await proxy(new NextRequest("https://example.com/dashboard", { headers }));
  assert.equal(dashboard.status, 200);
  const premium = await proxy(new NextRequest("https://example.com/api/scoring", { headers }));
  assert.equal(premium.status, 403);
  const memberToken = await signSession({ subject: "user_example", method: "whop", isMember: true, checkedAt: Date.now() });
  const allowed = await proxy(new NextRequest("https://example.com/api/scoring", { headers: { cookie: `nws_session=${memberToken}` } }));
  assert.equal(allowed.status, 200);
});

test("license login rejects membership IDs and cross-origin requests", async () => {
  const request = (origin: string, licenseKey: string) => new NextRequest("https://example.com/api/auth/verify-key", { method: "POST", headers: { origin, host: "example.com", "content-type": "application/json" }, body: JSON.stringify({ licenseKey }) });
  assert.equal((await verifyKey(request("https://example.com", "mem_someone_else"))).status, 400);
  assert.equal((await verifyKey(request("https://evil.example", "WHOP-VALID"))).status, 403);
  globalThis.fetch = (async () => Response.json({ id: "mem_valid", status: "active", product: { id: "prod_example" } })) as typeof fetch;
  const result = await verifyKey(request("https://example.com", "WHOP-VALID"));
  assert.equal(result.status, 200);
  assert.match(result.headers.get("set-cookie") ?? "", /nws_session=.*HttpOnly/i);
});

test("OAuth rejects bad state and permits verified non-members to sign in", async () => {
  process.env.WHOP_CLIENT_ID = "app_example";
  process.env.WHOP_CLIENT_SECRET = "test-client-secret";
  const makeRequest = (state: string) => new NextRequest(`https://www.nextwallstreet.com/api/auth/whop/callback?code=valid-code&state=${state}`, { headers: { cookie: "whop_oauth_state=expected; whop_oauth_verifier=test-verifier" } });
  const rejected = await oauthCallback(makeRequest("wrong"));
  assert.match(rejected.headers.get("location") ?? "", /login\?error=oauth/);
  globalThis.fetch = (async (url: string | URL | Request) => {
    if (String(url).endsWith("/oauth/token")) return Response.json({ access_token: "test-token" });
    if (String(url).endsWith("/oauth/userinfo")) return Response.json({ sub: "user_example" });
    return Response.json({ data: [] });
  }) as typeof fetch;
  const result = await oauthCallback(makeRequest("expected"));
  assert.match(result.headers.get("location") ?? "", /\/dashboard$/);
  const cookie = result.cookies.get("nws_session")?.value;
  assert.ok(cookie);
  assert.equal((await readSession(cookie))?.isMember, false);
});
