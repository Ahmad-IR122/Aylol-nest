import { expect, type Page } from "@playwright/test";

/**
 * With Clerk development keys, an email containing "+clerk_test" accepts this
 * fixed verification code, so the email-code step needs no inbox.
 */
export const CLERK_TEST_CODE = "424242";

export type Credentials = { email: string; password: string };

/**
 * Signs in through the Clerk form on /en/sign-in and waits until the browser has
 * left the sign-in page. `manualCodeEnv` names the env var that allows typing an
 * emailed code by hand (headed runs) for accounts without "+clerk_test".
 */
export async function signInWithClerk(page: Page, { email, password }: Credentials, manualCodeEnv: string) {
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

  if (!/\/sign-in/.test(new URL(page.url()).pathname)) return;

  if (email.includes("+clerk_test")) {
    await codeInput.click();
    await page.keyboard.type(CLERK_TEST_CODE);
    await expect(page).not.toHaveURL(/\/sign-in/, { timeout: 30_000 });
    return;
  }

  // A real inbox: with <manualCodeEnv>=1 and --headed, type the emailed code into
  // the browser window yourself; the session is then saved for reuse.
  // Fail (not skip) so the dependent tests are skipped with this reason,
  // instead of each one crashing on a missing storage-state file.
  if (!process.env[manualCodeEnv]) {
    throw new Error(
      "Clerk asked for an emailed verification code. Either use a +clerk_test email " +
        `(code ${CLERK_TEST_CODE} is entered automatically), or sign in once by hand: ` +
        `${manualCodeEnv}=1 npx playwright test --project=<project> --headed --retries=0`,
    );
  }
  console.log("Type the verification code from your email into the browser window (3 minutes)...");
  await expect(page).not.toHaveURL(/\/sign-in/, { timeout: 180_000 });
}
