import { authEnv } from "@/src/lib/env";

const ACTIVE = new Set(["active", "trialing", "completed"]);
const API = "https://api.whop.com/api/v1/memberships";

type Membership = { id?: unknown; status?: unknown; product_id?: unknown; product?: { id?: unknown }; user_id?: unknown; user?: { id?: unknown } };

function isActive(record: Membership, productId: string) {
  const product = record.product?.id ?? record.product_id;
  return product === productId && typeof record.status === "string" && ACTIVE.has(record.status.toLowerCase());
}

async function whopFetch(url: string) {
  const { apiKey, productId } = authEnv();
  if (!apiKey || !productId) throw new Error("Whop is not configured.");
  return fetch(url, { headers: { Authorization: `Bearer ${apiKey}`, "Api-Version-Date": "2026-12-09-3" }, cache: "no-store", signal: AbortSignal.timeout(7000) });
}

export async function verifyLicense(key: string): Promise<string | null> {
  const response = await whopFetch(`${API}/${encodeURIComponent(key)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Whop verification unavailable.");
  const record = await response.json() as Membership;
  return isActive(record, authEnv().productId) && typeof record.id === "string" && record.id.startsWith("mem_") ? record.id : null;
}

export async function lookupMembership(id: string): Promise<boolean> {
  if (!id.startsWith("mem_")) return false;
  const response = await whopFetch(`${API}/${encodeURIComponent(id)}`);
  if (response.status === 404) return false;
  if (!response.ok) throw new Error("Whop verification unavailable.");
  const record = await response.json() as Membership;
  return record.id === id && isActive(record, authEnv().productId);
}

export async function lookupUserMembership(userId: string): Promise<boolean> {
  const params = new URLSearchParams({ user_id: userId, product_id: authEnv().productId, first: "100" });
  for (let page = 0; page < 10; page++) {
    const response = await whopFetch(`${API}?${params}`);
    if (!response.ok) throw new Error("Whop verification unavailable.");
    const body = await response.json();
    const records: unknown = Array.isArray(body) ? body : body.data;
    if (!Array.isArray(records)) throw new Error("Unexpected Whop response.");
    if (records.some((item: Membership) => (item.user?.id ?? item.user_id) === userId && isActive(item, authEnv().productId))) return true;
    if (!body.page_info?.has_next_page) return false;
    const cursor = body.page_info.end_cursor;
    if (typeof cursor !== "string" || !cursor || cursor === params.get("after")) throw new Error("Invalid Whop pagination.");
    params.set("after", cursor);
  }
  throw new Error("Whop membership lookup exceeded the page limit.");
}
