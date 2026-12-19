import fs from "node:fs";
import path from "node:path";

import { expect, test as setup } from "@playwright/test";

import { signInWithClerk } from "../utils/clerk";
import { CUSTOMER_STATE, customerCredentials } from "../utils/customer";

/**
 * Signs in once as the customer (non-admin) test user and saves the session to
 * `.auth/customer.json`, which the `customer` project reuses for every test.
 */
setup("sign in as customer", async ({ page }) => {
  const creds = customerCredentials();
  setup.skip(!creds, "Set E2E_USER_EMAIL and E2E_USER_PASSWORD to run the customer tests");
  setup.setTimeout(240_000);

  await signInWithClerk(page, creds!, "E2E_USER_MANUAL_CODE");

  // A customer sees "My Orders"; an admin would see "Dashboard" instead.
  await page.goto("/en");
  const banner = page.getByRole("banner");
  await expect(banner.getByRole("link", { name: "My Orders" })).toBeVisible({ timeout: 20_000 });
  await expect(
    banner.getByRole("link", { name: "Dashboard" }),
    "The E2E customer user has the admin role; use a non-admin account",
  ).toHaveCount(0);

  fs.mkdirSync(path.dirname(CUSTOMER_STATE), { recursive: true });
  await page.context().storageState({ path: CUSTOMER_STATE });
});
