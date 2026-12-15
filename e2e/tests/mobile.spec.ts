import { expect, test } from "../fixtures/test";

/** Runs in the mobile-chrome / mobile-safari projects. */
test.describe("Mobile menu", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en");
  });

  test("desktop nav is hidden and the menu button is shown", async ({ header }) => {
    await expect(header.menuToggle).toBeVisible();
    await expect(header.root.getByRole("navigation")).toHaveCount(0);
  });

  test("menu opens with all links and closes after navigating", async ({ page, header }) => {
    await header.menuToggle.click();
    const menu = header.root.getByRole("navigation");
    await expect(menu).toBeVisible();
    for (const name of ["Home", "Explore", "Boys", "Girls", "Babies"]) {
      await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(menu.getByRole("link", { name: /Open bag/ })).toBeVisible();

    await menu.getByRole("link", { name: "Girls", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/girls$/);
    await expect(header.root.getByRole("navigation")).toHaveCount(0);
  });

  test("menu button toggles the menu closed again", async ({ header }) => {
    await header.menuToggle.click();
    await expect(header.root.getByRole("navigation")).toBeVisible();
    await header.menuToggle.click();
    await expect(header.root.getByRole("navigation")).toHaveCount(0);
  });

  test("bag link in the menu opens the bag", async ({ page, header }) => {
    await header.menuToggle.click();
    await header.root.getByRole("navigation").getByRole("link", { name: /Open bag/ }).click();
    await expect(page).toHaveURL(/\/en\/cart$/);
  });
});

test.describe("Responsive layout", () => {
  const pages = ["/en", "/en/boys", `/en/products/demo-newborn-sets-striped`, "/en/cart", "/en/checkout", "/en/contact", "/en/faq", "/ar"];
  const widths = [320, 375, 430, 768, 1024, 1440];

  for (const path of pages) {
    test(`${path} has no horizontal overflow from 320px to 1440px`, async ({ page }) => {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.waitForLoadState("networkidle").catch(() => {});
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect.soft(overflow, `${path} overflows by ${overflow}px at ${width}px`).toBeLessThanOrEqual(1);
      }
    });
  }

  test("tap targets in the header are at least 44px on phones", async ({ page, header }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/en");
    for (const target of [header.menuToggle, header.themeToggle, header.languageSwitch()]) {
      const box = await target.boundingBox();
      expect(box, "element should be visible").not.toBeNull();
      expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
    }
  });
});
