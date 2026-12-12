import test from "node:test";
import assert from "node:assert/strict";
import { createWhopAccessToken, readWhopAccessToken, WHOP_ACCESS_MAX_AGE } from "./whop-access-token";

const SECRET = "test-only-secret";
const NOW = 1_800_000_000;

test("signed Whop access tokens validate only for the matching secret and lifetime", () => {
  const token = createWhopAccessToken("mem_verified_123", SECRET, NOW);
  assert.equal(readWhopAccessToken(token, SECRET, NOW), "mem_verified_123");
  assert.equal(readWhopAccessToken(token, "wrong-secret", NOW), null);
  assert.equal(readWhopAccessToken(token, SECRET, NOW + WHOP_ACCESS_MAX_AGE), null);
  assert.equal(readWhopAccessToken(`${token}tampered`, SECRET, NOW), null);
  assert.equal(readWhopAccessToken("not-a-token", SECRET, NOW), null);
  assert.equal(readWhopAccessToken(token, undefined, NOW), null);
});
