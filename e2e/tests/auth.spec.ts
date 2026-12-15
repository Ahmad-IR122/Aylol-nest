import { expect, test } from "../fixtures/test";

test.describe("Authentication & protected routes (signed out)", () => {
  test("sign-in page shows the Clerk form", async ({ page }) => {
    await page.goto("/en/sign-in");
    await expect(page.getByText("Sign in to Aylol Nest")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('input[name="identifier"]')).toBeVisible();
    await expect(page.getByRole("button", { name: /Continue with Google/ })).toBeVisible();
  });

  test("sign-up page is reachable", async ({ page }) => {
    const res = await page.goto("/en/sign-up");
    expect(res?.status()).toBeLessThan(400);
    await expect(page.getByText(/Create your account|Sign up/i).first()).toBeVisible({ timeout: 20_000 });
  });

  const protectedRoutes = [
    { path: "/en/orders", returnTo: "%2Fen%2Forders" },
    { path: "/en/account", returnTo: "%2Fen%2Faccount" },
  ];
  for (const { path, returnTo } of protectedRoutes) {
    test(`${path} redirects to sign-in with a return URL`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/en/sign-in\\?returnTo=${returnTo}`));
    });
  }

  for (const path of ["/en/admin", "/en/admin/products", "/en/admin/orders", "/en/admin/customers"]) {
    test(`${path} is not accessible to guests`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/sign-in/);
      await expect(page.getByRole("heading", { name: /Dashboard/i })).toHaveCount(0);
    });
  }

  test("guests do not see the admin dashboard link", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByRole("link", { name: /Dashboard/ })).toHaveCount(0);
  });

  test("invalid credentials are rejected by Clerk", async ({ page }) => {
    await page.goto("/en/sign-in");
    const identifier = page.locator('input[name="identifier"]');
    await identifier.fill("no-such-user-e2e@example.com");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByText(/couldn.t find your account|not found|invalid|password/i).first()).toBeVisible({
      timeout: 20_000,
    });
  });
});
