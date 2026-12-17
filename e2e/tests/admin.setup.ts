import fs from "node:fs";
import path from "node:path";

import { expect, test as setup } from "@playwright/test";

import { ADMIN_STATE, adminCredentials } from "../utils/admin";

/**
 * Signs in once as the admin test user and saves the session to
 * `.auth/admin.json`, which the `admin` project reuses for every test.
 *
 * With Clerk development keys, an email containing "+clerk_test" accepts the
 * fixed verification code 424242, so the email-code step needs no inbox.
 */
const CLERK_TEST_CODE = "424242";

setup("sign in as admin", async ({ page }) => {
  const creds = adminCredentials();
  setup.skip(!creds, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the admin tests");
  // Leaves time to type an emailed code by hand (see below).
  setup.setTimeout(240_000);
  const { email, password } = creds!;

  await page.goto("/en/sign-in");
  const identifier = page.locator('input[name="identifier"]');
  await expect(identifier).toBeVisible({ timeout: 20_000 });
  await identifier.fill(email);

  // Clerk shows the password field either with the email or on a second step.
  const passwordInput = page.locator('input[name="password"]');
  if (!(await passwordInput.isVisible())) {
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(passwordInput).toBeVisible({ timeout: 20_000 });
  }
  await passwordInput.fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  // Either we're signed in, or Clerk asks for an emailed verification code.
  const codeInput = page.locator('input[autocomplete="one-time-code"], input[name="code"]').first();
  await expect(async () => {
    const signedIn = !/\/sign-in/.test(new URL(page.url()).pathname);
    expect(signedIn || (await codeInput.isVisible())).toBe(true);
  }).toPass({ timeout: 30_000 });

  if (/\/sign-in/.test(new URL(page.url()).pathname)) {
    if (email.includes("+clerk_test")) {
      await codeInput.click();
      await page.keyboard.type(CLERK_TEST_CODE);
      await expect(page).not.toHaveURL(/\/sign-in/, { timeout: 30_000 });
    } else {
      // A real inbox: with E2E_ADMIN_MANUAL_CODE=1 and --headed, type the emailed
      // code into the browser window yourself; the session is then saved for reuse.
      // Fail (not skip) so the dependent admin tests are skipped with this reason,
      // instead of each one crashing on a missing .auth/admin.json.
      if (!process.env.E2E_ADMIN_MANUAL_CODE) {
        throw new Error(
          "Clerk asked for an emailed verification code. Either use a +clerk_test admin email " +
            "(code 424242 is entered automatically), or sign in once by hand: " +
            "E2E_ADMIN_MANUAL_CODE=1 npx playwright test --project=admin --headed --retries=0",
        );
      }
      console.log("Type the verification code from your email into the browser window (3 minutes)...");
      await expect(page).not.toHaveURL(/\/sign-in/, { timeout: 180_000 });
    }
  }

  // The account must have the admin role, otherwise /admin redirects away.
  await page.goto("/en/admin");
  await expect(page, "The E2E admin user is signed in but is not an admin").toHaveURL(/\/en\/admin/);
  await expect(page.getByRole("heading", { level: 1, name: "Admin Dashboard" })).toBeVisible();

  fs.mkdirSync(path.dirname(ADMIN_STATE), { recursive: true });
  await page.context().storageState({ path: ADMIN_STATE });
});
