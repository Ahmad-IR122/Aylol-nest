import { expect, test } from "../fixtures/test";
import { CATEGORY_PAGES } from "../utils/test-data";

const productGrid = (page: import("@playwright/test").Page) => page.locator("main article");

test.describe("Category listings", () => {
  for (const { path, h1 } of CATEGORY_PAGES) {
    test(`${path} shows products or an empty-state message`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);

      const empty = page.getByText(/No (Explore )?products are available/);
      await expect(productGrid(page).first().or(empty)).toBeVisible();

      const cards = await productGrid(page).count();
      if (cards === 0) return;

      expect(cards).toBeLessThanOrEqual(12); // page size
      const first = productGrid(page).first();
      await expect(first.getByRole("heading", { level: 3 })).not.toBeEmpty();
      await expect(first.getByText(/₪\d/).first()).toBeVisible();
      await expect(first.locator('a[href*="/products/"]').first()).toHaveAttribute(
        "href",
        /^\/en\/products\/[\w-]+$/,
      );
    });
  }

  test("product cards link to a working product page", async ({ page }) => {
    await page.goto("/en/boys");
    const card = productGrid(page).first();
    const name = (await card.getByRole("heading", { level: 3 }).innerText()).trim();
    await card.locator('a[href*="/products/"]').first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  });

  test("every price on a listing is a positive shekel amount", async ({ page }) => {
    await page.goto("/en/new-arrivals");
    await expect(productGrid(page).first()).toBeVisible();
    const prices = await productGrid(page)
      .getByText(/^₪[\d,.]+$/)
      .allInnerTexts();
    expect(prices.length).toBeGreaterThan(0);
    for (const price of prices) {
      expect(Number(price.replace(/[^\d.]/g, ""))).toBeGreaterThan(0);
    }
  });
});

test.describe("Pagination", () => {
  test("Next / Previous move between pages", async ({ page }) => {
    await page.goto("/en/boys");
    const pager = page.getByRole("navigation", { name: "Product pages" });
    await expect(pager).toContainText(/Page 1 of \d+/);

    const firstPageNames = await productGrid(page).getByRole("heading", { level: 3 }).allInnerTexts();

    await pager.getByRole("link", { name: "Next" }).click();
    await expect(page).toHaveURL(/[?&]page=2/);
    await expect(pager).toContainText(/Page 2 of \d+/);
    await expect(productGrid(page).first()).toBeVisible();

    const secondPageNames = await productGrid(page).getByRole("heading", { level: 3 }).allInnerTexts();
    expect(secondPageNames.some((n) => firstPageNames.includes(n))).toBe(false);

    await pager.getByRole("link", { name: "Previous" }).click();
    await expect(pager).toContainText(/Page 1 of \d+/);
  });

  test("an out-of-range page is not found and stays out of search results", async ({ page }) => {
    for (const path of ["/en/boys?page=99", "/en/explore?page=99"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
      await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    }
  });

  test("invalid page parameter does not crash the listing", async ({ page }) => {
    for (const value of ["0", "-1", "abc"]) {
      const response = await page.goto(`/en/boys?page=${value}`);
      expect(response?.status(), `page=${value}`).toBeLessThan(500);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Boys Clothing");
    }
  });
});
