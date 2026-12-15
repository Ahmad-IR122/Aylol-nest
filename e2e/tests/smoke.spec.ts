import { expect, test } from "../fixtures/test";
import { PUBLIC_PAGES } from "../utils/test-data";

test.describe("Smoke: every public page loads @smoke", () => {
  for (const { path, title, h1 } of PUBLIC_PAGES) {
    test(`${path} renders with title, heading, header and footer`, async ({
      page,
      consoleErrors,
    }) => {
      const response = await page.goto(path);
      expect(response?.status(), `HTTP status for ${path}`).toBeLessThan(400);

      await expect(page).toHaveTitle(title);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(h1);
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("contentinfo")).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");

      await page.waitForLoadState("networkidle").catch(() => {});
      expect(consoleErrors, `console errors on ${path}`).toEqual([]);
    });
  }

  test("root URL redirects to a locale", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/(en|ar)\/?$/);
  });

  test("no broken images on the home page", async ({ page }) => {
    await page.goto("/en");
    await page.waitForLoadState("networkidle").catch(() => {});
    // Scroll to trigger lazy images.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 100));
      }
    });
    const broken = await page.locator("img").evaluateAll((imgs) =>
      (imgs as HTMLImageElement[])
        .filter((img) => img.complete && img.naturalWidth === 0 && img.loading !== "lazy")
        .map((img) => img.currentSrc || img.src),
    );
    expect(broken).toEqual([]);
  });
});
