import { expect, test } from "../fixtures/test";

test.describe("Language switching (English ⇄ Arabic)", () => {
  test("switching to Arabic keeps the page and flips to RTL", async ({ page, header }) => {
    await page.goto("/en/faq");
    await expect(header.languageSwitch()).toHaveText("عربي");
    await header.languageSwitch().click();

    await expect(page).toHaveURL(/\/ar\/faq$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("الأسئلة الشائعة");
    await expect(page).toHaveTitle(/أيلول نيست/);
  });

  test("switching back to English restores LTR", async ({ page, header }) => {
    await page.goto("/ar");
    await expect(header.languageSwitch()).toHaveAttribute("aria-label", "Switch to English");
    await header.languageSwitch().click();
    await expect(page).toHaveURL(/\/en\/?$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Little Outfits");
  });

  test("Arabic navigation links stay in the Arabic locale", async ({ page, header }) => {
    await page.goto("/ar");
    const expected = ["الرئيسية", "استكشف", "الأولاد", "البنات", "المواليد"];
    for (const label of expected) await expect(header.navLink(label)).toBeVisible();
    await expect(header.navLink("الأولاد")).toHaveAttribute("href", "/ar/boys");
    await header.navLink("الأولاد").click();
    await expect(page).toHaveURL(/\/ar\/boys$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("Arabic product page shows Arabic add-to-cart text", async ({ page }) => {
    await page.goto("/ar");
    await expect(page.locator("main article").first()).toBeVisible();
    await expect(page.getByText("اضافة الى السلة").first()).toBeVisible();
  });

  for (const path of ["/ar/explore", "/ar/boys", "/ar/girls", "/ar/babies", "/ar/contact", "/ar/faq", "/ar/cart"]) {
    test(`${path} renders in Arabic with no English heading`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBeLessThan(400);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      const h1 = await page.getByRole("heading", { level: 1 }).innerText();
      expect(h1, "heading should contain Arabic characters").toMatch(/[؀-ۿ]/);
    });
  }
});
