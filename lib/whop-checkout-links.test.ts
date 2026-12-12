import test from "node:test";
import assert from "node:assert/strict";
import { buildLifetimeCheckoutUrl, getLifetimeCheckoutUrl } from "./whop-checkout-links";

test("uses the requested Whop checkout without a stale session", () => {
  const url = new URL(getLifetimeCheckoutUrl());
  assert.equal(url.origin, "https://whop.com");
  assert.equal(url.pathname, "/checkout/ch_1lB5uiuzPykUtqb/");
  assert.equal(url.searchParams.has("session"), false);
});

test("adds an optional buyer email to the checkout", () => {
  const url = new URL(buildLifetimeCheckoutUrl({ email: "buyer@example.com" }));
  assert.equal(url.searchParams.get("email"), "buyer@example.com");
});
