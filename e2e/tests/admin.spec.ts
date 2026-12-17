import { expect, test } from "../fixtures/test";
import { ADMIN_PAGES, adminCredentials } from "../utils/admin";

/**
 * Admin dashboard, signed in as the E2E admin user (see admin.setup.ts).
 *
 * Read-only by design: these tests run against production, so they open
 * forms and dialogs but never save, edit, delete or change a status.
 */
test.skip(!adminCredentials(), "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the admin tests");

/**
 * Visible text of the page's main area. Waits for the h1 first: while Next.js
 * streams a page, a hidden copy of <main> briefly sits in the DOM, and a role
 * locator skips hidden elements.
 */
const mainText = async (page: import("@playwright/test").Page) => {
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  return (await page.getByRole("main").innerText()).replace(/\s+/g, " ");
};

test.describe("Admin dashboard", () => {
  for (const { path, en } of ADMIN_PAGES) {
    test(`/en/${path} loads for an admin`, async ({ page, consoleErrors }) => {
      const res = await page.goto(`/en/${path}`);
      expect(res?.status()).toBeLessThan(400);
      await expect(page).toHaveURL(new RegExp(`/en/${path}$`));
      await expect(page.getByRole("heading", { level: 1, name: en, exact: true })).toBeVisible();
      await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
      expect(consoleErrors).toEqual([]);
    });
  }

  for (const { path, ar } of ADMIN_PAGES.filter((p) => "ar" in p)) {
    test(`/ar/${path} renders right-to-left in Arabic`, async ({ page }) => {
      await page.goto(`/ar/${path}`);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.getByRole("heading", { level: 1, name: ar as string })).toBeVisible();
    });
  }

  test("sidebar links reach every admin page", async ({ page }) => {
    await page.goto("/en/admin");
    for (const name of ["Products", "Categories", "Orders", "Customers", "Shipping", "Messages", "Dashboard"]) {
      const link = page.getByRole("link", { name, exact: true }).locator("visible=true").first();
      const href = await link.getAttribute("href");
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
    }
  });

  test("overview order-status counts add up to total orders", async ({ page }) => {
    await page.goto("/en/admin");
    const text = await mainText(page);
    const total = Number(text.match(/Total orders (\d+)/)?.[1]);
    const byStatus = text.split("Orders by status")[1] ?? "";
    const statuses = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
    const sum = statuses.reduce((acc, s) => acc + Number(byStatus.match(new RegExp(`${s} (\\d+)`))?.[1] ?? NaN), 0);
    expect(total).toBeGreaterThan(0);
    expect(sum).toBe(total);
  });

  // Regression test: the overview used to count soft-deleted customers (#50).
  test("overview customer total matches the customers list", async ({ page }) => {
    await page.goto("/en/admin/customers");
    // Count only visible rows: while Next.js streams the page, a hidden copy of
    // the table (and its pager) briefly sits in the DOM.
    const rows = page.locator("table tbody tr").locator("visible=true");
    await expect(rows.first()).toBeVisible();
    const pager = page.getByText(/^Page \d+ of \d+$/).locator("visible=true").first();
    test.skip((await pager.innerText()).trim() !== "Page 1 of 1", "Customers list spans several pages");
    const listed = await rows.count();
    await page.goto("/en/admin");
    const total = Number((await mainText(page)).match(/Total customers (\d+)/)?.[1]);
    expect(total).toBe(listed);
  });
});

test.describe("Admin orders", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en/admin/orders");
    await expect(page.locator("table tbody tr").first()).toBeVisible();
  });

  test("search with no match shows the empty state", async ({ page }) => {
    await page.getByPlaceholder("Order number or customer name").fill("zzzz-e2e-no-match");
    await expect(page.locator("table tbody tr")).toHaveCount(0);
    await expect(page.getByText("No orders match these filters")).toBeVisible();
  });

  test("search by order number narrows the list", async ({ page }) => {
    const firstNumber = (await page.locator("table tbody tr td").first().innerText()).trim();
    await page.getByPlaceholder("Order number or customer name").fill(firstNumber);
    await expect(page.locator("table tbody tr")).toHaveCount(1);
    await expect(page.locator("table tbody tr td").first()).toHaveText(firstNumber);
  });

  for (const status of ["Pending", "Delivered", "Cancelled"]) {
    test(`status filter "${status}" shows only ${status} orders`, async ({ page }) => {
      await page.locator("main select").first().selectOption({ label: status });
      const cells = page.locator("table tbody tr td:nth-child(7)");
      await expect(async () => {
        const values = (await cells.allInnerTexts()).map((v) => v.trim());
        expect(values.every((v) => v === status)).toBe(true);
      }).toPass();
    });
  }

  test("order details dialog opens and closes without changes", async ({ page }) => {
    const number = (await page.locator("table tbody tr td").first().innerText()).trim();
    await page.locator("table tbody tr").first().getByRole("button", { name: "View details" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(`Order details · ${number}`);
    await expect(dialog).toContainText("Purchased items");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("pager moves between pages", async ({ page }) => {
    const next = page.getByRole("button", { name: "Next page" });
    const prev = page.getByRole("button", { name: "Previous page" });
    await expect(prev).toBeDisabled();
    test.skip(await next.isDisabled(), "Only one page of orders");
    const first = await page.locator("table tbody tr td").first().innerText();
    await next.click();
    await expect(page.locator("table tbody tr td").first()).not.toHaveText(first);
    await expect(prev).toBeEnabled();
  });
});

test.describe("Admin products", () => {
  test("Add New Product form opens and closes without saving", async ({ page }) => {
    await page.goto("/en/admin/products");
    await page.getByRole("button", { name: "Add New Product" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Add New Product");
    await expect(dialog.locator('select[name="category"]')).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("product images load", async ({ page }) => {
    await page.goto("/en/admin/products", { waitUntil: "networkidle" });
    const broken = await page
      .locator("main img")
      .evaluateAll((imgs) => imgs.filter((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth === 0).length);
    expect(broken).toBe(0);
  });

  // Regression test: same-named sub-categories used to be indistinguishable (#50).
  test("category options in the product form have unique labels", async ({ page }) => {
    await page.goto("/en/admin/products");
    await page.getByRole("button", { name: "Add New Product" }).click();
    const select = page.getByRole("dialog").locator('select[name="category"]');
    // The select shows a single "Loading categories…" option until the list arrives.
    await expect(select).toBeEnabled();
    await expect(select.locator("option")).not.toHaveCount(1);
    const labels = (await select.locator("option").allInnerTexts())
      .map((l) => l.trim())
      .filter(Boolean);
    expect(new Set(labels).size).toBe(labels.length);
  });
});

test.describe("Admin customers, shipping and messages", () => {
  test("customer details page shows profile and totals", async ({ page }) => {
    await page.goto("/en/admin/customers");
    await page.locator('main a[href*="/admin/customers/"]').locator("visible=true").first().click();
    await expect(page).toHaveURL(/\/en\/admin\/customers\/[a-f0-9]{24}$/);
    await expect(page.getByText("Customer profile and recent orders")).toBeVisible();
    await expect(page.getByText("Total orders")).toBeVisible();
    await expect(page.getByText("Total spent")).toBeVisible();
  });

  test("shipping lists delivery regions with fees", async ({ page }) => {
    await page.goto("/en/admin/shipping");
    await expect(page.getByText(/Shipping fee \(ILS\)/).first()).toBeVisible();
    await expect(page.getByText(/₪\d+\.\d{2}/).first()).toBeVisible();
  });

  test("signed-in admin sees the Dashboard link in the storefront header", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByRole("link", { name: /Dashboard/ }).first()).toBeVisible();
  });
});
