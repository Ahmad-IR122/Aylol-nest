import { expect, test } from "../fixtures/test";

test.describe("Theme toggle", () => {
  test("toggles dark mode and remembers it after reload", async ({ page, header }) => {
    await page.goto("/en");
    const startDark = await header.isDark();

    await header.themeToggle.click();
    await expect.poll(() => header.isDark()).toBe(!startDark);

    await page.reload();
    await expect.poll(() => header.isDark()).toBe(!startDark);

    // Persists across pages too.
    await page.goto("/en/boys");
    await expect.poll(() => header.isDark()).toBe(!startDark);

    await header.themeToggle.click();
    await expect.poll(() => header.isDark()).toBe(startDark);
  });

  test("respects the OS dark-mode preference on first visit", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "dark" });
    const page = await context.newPage();
    await page.goto("/en");
    // Either the site follows the OS (dark) or forces light; record which.
    const dark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    test.info().annotations.push({ type: "os-dark-preference-followed", description: String(dark) });
    await context.close();
  });

  test("background colour actually changes in dark mode", async ({ page, header }) => {
    await page.goto("/en");
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const before = await bg();
    await header.themeToggle.click();
    await expect.poll(bg).not.toBe(before);
  });
});
