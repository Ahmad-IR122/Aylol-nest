import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { planRelinks } from "../src/scripts/relink-clerk-users.mjs";
import {
  clerkAuthorizedParties,
  customDomainOrigin,
  LEGACY_HOST,
} from "../src/lib/seo/site-origin.ts";

const names = [
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "VERCEL_PROJECT_PRODUCTION_URL",
];
const saved = names.map((name) => process.env[name]);
function environment(...values) {
  names.forEach((name, index) => {
    if (values[index] === undefined) delete process.env[name];
    else process.env[name] = values[index];
  });
}
afterEach(() => environment(...saved));

test("the old address only redirects once the shop has its own HTTPS domain", () => {
  environment("https://shop.test");
  assert.equal(customDomainOrigin(), "https://shop.test");
  for (const url of [`https://${LEGACY_HOST}`, "http://localhost:3000", undefined]) {
    environment(url);
    assert.equal(customDomainOrigin(), undefined);
  }
  environment(undefined, undefined, LEGACY_HOST);
  assert.equal(customDomainOrigin(), undefined);
});

test("only live Clerk keys restrict sessions to the shop's domain", () => {
  environment("https://shop.test/en", "pk_live_example");
  assert.deepEqual(clerkAuthorizedParties(), ["https://shop.test"]);
  environment("https://shop.test", "pk_test_example");
  assert.equal(clerkAuthorizedParties(), undefined);
  environment(undefined, "pk_live_example");
  assert.equal(clerkAuthorizedParties(), undefined);
});

test("relinking moves imported accounts and leaves everything uncertain alone", () => {
  const plan = planRelinks(
    [
      { _id: 1, clerkId: "dev_admin", role: "admin" },
      { _id: 2, clerkId: "dev_not_imported", role: "customer" },
      { _id: 3, clerkId: "live_done", role: "customer" },
      { _id: 4, clerkId: "dev_duplicate", role: "customer" },
      { _id: 5, clerkId: "live_duplicate", role: "customer" },
    ],
    [
      { id: "live_admin", externalId: "dev_admin" },
      { id: "live_done", externalId: "dev_done" },
      { id: "live_duplicate", externalId: "dev_duplicate" },
      { id: "live_new", externalId: null },
    ],
  );
  assert.deepEqual(plan.relink, [{ _id: 1, from: "dev_admin", to: "live_admin" }]);
  assert.deepEqual(
    plan.missing.map((user) => user._id),
    [2],
  );
  assert.deepEqual(
    plan.conflicts.map((user) => user._id),
    [4],
  );
  assert.equal(plan.alreadyLinked, 2);
});
