import fs from "node:fs";
import path from "node:path";

import { expect, test as setup } from "@playwright/test";

import { ADMIN_STATE, adminCredentials } from "../utils/admin";
import { signInWithClerk } from "../utils/clerk";

/**
 * Signs in once as the admin test user and saves the session to
 * `.auth/admin.json`, which the `admin` project reuses for every test.
 */
setup("sign in as admin", async ({ page }) => {
  const creds = adminCredentials();
  setup.skip(!creds, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the admin tests");
  // Leaves time to type an emailed code by hand.
  setup.setTimeout(240_000);

  await signInWithClerk(page, creds!, "E2E_ADMIN_MANUAL_CODE");

  // The account must have the admin role, otherwise /admin redirects away.
  await page.goto("/en/admin");
  await expect(page, "The E2E admin user is signed in but is not an admin").toHaveURL(/\/en\/admin/);
  await expect(page.getByRole("heading", { level: 1, name: "Admin Dashboard" })).toBeVisible();

  fs.mkdirSync(path.dirname(ADMIN_STATE), { recursive: true });
  await page.context().storageState({ path: ADMIN_STATE });
});
