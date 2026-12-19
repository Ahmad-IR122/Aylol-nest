import { expect, test } from "../fixtures/test";
import { CartPage } from "../pages/CartPage";
import { CUSTOMER_STATE, customerCredentials, pageApi } from "../utils/customer";
import { formatPrice, PRODUCT, SHIPPING_REGIONS } from "../utils/test-data";

/**
 * Signed-in customer (non-admin) flows. Uses the session saved by
 * customer.setup.ts. Every test shares one account and its server-side bag, so the
 * file runs serially and empties the bag before each test and at the end.
 *
 * Nothing here places an order or sends a message.
 */
test.skip(!customerCredentials(), "Set E2E_USER_EMAIL and E2E_USER_PASSWORD to run the customer tests");
test.use({ storageState: CUSTOMER_STATE });
test.describe.configure({ mode: "serial" });

const ZERO_ID = "000000000000000000000000";

test.beforeEach(async ({ page }) => {
  // Load a page first so Clerk refreshes the session, then empty the bag.
  await page.goto("/en");
  const res = await pageApi(page, "DELETE", "/api/cart");
  expect(res.status, "Could not empty the customer's bag").toBeLessThan(300);
});

test.afterAll(async ({ browser }) => {
  const context = await browser.newContext({ storageState: CUSTOMER_STATE });
  const page = await context.newPage();
  await page.goto("/en");
  await pageApi(page, "DELETE", "/api/cart");
  await context.close();
});

test.describe("Signed-in customer: header and account", () => {
  test("header shows My Orders and the user menu, not the admin Dashboard", async ({ header }) => {
    await expect(header.root.getByRole("link", { name: "My Orders" })).toBeVisible({ timeout: 20_000 });
    await expect(header.root.getByRole("button", { name: "Open user menu" })).toBeVisible();
    await expect(header.root.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
    await expect(header.signInLink).toHaveCount(0);
  });

  test("My Orders page loads for the customer", async ({ page, consoleErrors }) => {
    await page.goto("/en/orders");
    await expect(page).toHaveURL(/\/en\/orders$/);
    await expect(page.getByRole("heading", { level: 1, name: "My Orders" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Review your orders and their current status.")).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("My Orders page is translated in Arabic", async ({ page }) => {
    await page.goto("/ar/orders");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "طلباتي" })).toBeVisible({ timeout: 20_000 });
  });

  test("account page shows the customer's profile", async ({ page }) => {
    await page.goto("/en/account");
    await expect(page).toHaveURL(/\/en\/account/);
    await expect(page.getByRole("heading", { name: "Profile details" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(customerCredentials()!.email, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Security" })).toBeVisible();
  });

  for (const path of ["/en/admin", "/en/admin/orders", "/en/admin/customers"]) {
    test(`${path} sends a customer back to the store`, async ({ page }) => {
      await page.goto(path);
      await expect(page).not.toHaveURL(/\/admin/);
      await expect(page).not.toHaveURL(/\/sign-in/);
      await expect(page.getByRole("heading", { name: "Admin Dashboard" })).toHaveCount(0);
    });
  }
});

test.describe("Signed-in customer: bag", () => {
  test("an added item is saved to the customer's server-side bag", async ({ page, product, header }) => {
    await product.goto(PRODUCT.slug);
    await product.addVariantToCart(1);
    await header.expectBagCount(1);

    const res = await pageApi(page, "GET", "/api/cart");
    expect(res.status).toBe(200);
    const cart = (res.body as { cart: { id: string | null; itemCount: number; items: { slug: string }[] } }).cart;
    expect(cart.id, "A signed-in customer's bag has a server id").toBeTruthy();
    expect(cart.itemCount).toBe(1);
    expect(cart.items.map((i) => i.slug)).toContain(PRODUCT.slug);
  });

  test("the bag survives a reload and a new tab", async ({ page, product, context }) => {
    await product.goto(PRODUCT.slug);
    await product.addVariantToCart(1);

    const other = await context.newPage();
    const cartInOtherTab = new CartPage(other);
    await cartInOtherTab.goto();
    await expect(cartInOtherTab.item(PRODUCT.name)).toBeVisible();
    await other.close();

    await page.reload();
    const cart = new CartPage(page);
    await cart.goto();
    await expect(cart.countText).toHaveText("1 item");
  });

  test("quantity controls, item subtotal and clear cart work", async ({ page, product }) => {
    await product.goto(PRODUCT.slug);
    const unit = await product.priceValue();
    await product.addVariantToCart(1);

    const cart = new CartPage(page);
    await cart.goto();
    await expect(cart.decrease(PRODUCT.name)).toBeDisabled();

    await cart.increase(PRODUCT.name).click();
    await expect(cart.quantity(PRODUCT.name)).toHaveText("2");
    await expect(cart.itemSubtotal(PRODUCT.name)).toContainText(formatPrice(unit * 2));
    await expect(cart.subtotal).toContainText(formatPrice(unit * 2));

    await cart.decrease(PRODUCT.name).click();
    await expect(cart.quantity(PRODUCT.name)).toHaveText("1");
    await expect(cart.subtotal).toContainText(formatPrice(unit));

    await cart.clearCart.click();
    await expect(cart.emptyMessage).toBeVisible();
    await expect(cart.countText).toHaveText("No items yet");
  });

  test("checkout shows the bag and adds the region's delivery fee (no order placed)", async ({
    page,
    product,
    checkout,
  }) => {
    await product.goto(PRODUCT.slug);
    const unit = await product.priceValue();
    await product.addVariantToCart(1);

    await checkout.goto();
    await expect(checkout.heading).toBeVisible();
    await expect(page.getByText("Loading current shipping fees…")).toBeHidden({ timeout: 15_000 });
    await expect(checkout.summary).toContainText(PRODUCT.name);
    await expect(page.getByText("Cash on delivery")).toBeVisible();

    for (const region of SHIPPING_REGIONS.slice(0, 2)) {
      await checkout.chooseRegion(region.name);
      expect(await checkout.rowValue("Subtotal")).toBeCloseTo(unit, 2);
      expect(await checkout.rowValue("Shipping")).toBeCloseTo(region.fee, 2);
      expect(await checkout.rowValue("Estimated total")).toBeCloseTo(unit + region.fee, 2);
    }
  });
});

test.describe("Signed-in customer: API access", () => {
  test("GET /api/cart returns the customer's bag", async ({ page }) => {
    const res = await pageApi(page, "GET", "/api/cart");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ cart: { items: [], itemCount: 0 } });
  });

  test("cart item endpoints validate their input", async ({ page }) => {
    const add = await pageApi(page, "POST", "/api/cart/items", { slug: PRODUCT.slug, quantity: -5 });
    expect(add.status).toBe(400);
    const patch = await pageApi(page, "PATCH", "/api/cart/items/not-an-id", { quantity: 2 });
    expect(patch.status).toBe(400);
    const del = await pageApi(page, "DELETE", "/api/cart/items/not-an-id");
    expect(del.status).toBe(400);
  });

  test("POST /api/checkout with an empty body is rejected", async ({ page }) => {
    const res = await pageApi(page, "POST", "/api/checkout", {});
    expect(res.status).toBe(400);
  });

  // Ids are all-zero placeholders: even if a guard were missing, nothing real is touched.
  const adminEndpoints: [string, string][] = [
    ["GET", "/api/admin/categories"],
    ["POST", "/api/admin/categories"],
    ["GET", `/api/admin/categories/${ZERO_ID}`],
    ["PATCH", `/api/admin/categories/${ZERO_ID}`],
    ["DELETE", `/api/admin/categories/${ZERO_ID}`],
    ["PATCH", `/api/admin/customers/${ZERO_ID}`],
    ["DELETE", `/api/admin/customers/${ZERO_ID}`],
    ["GET", "/api/admin/explore"],
    ["PUT", "/api/admin/explore"],
    ["GET", "/api/admin/orders"],
    ["GET", `/api/admin/orders/${ZERO_ID}`],
    ["PATCH", `/api/admin/orders/${ZERO_ID}`],
    ["GET", "/api/admin/products"],
    ["POST", "/api/admin/products"],
    ["GET", `/api/admin/products/${ZERO_ID}`],
    ["PATCH", `/api/admin/products/${ZERO_ID}`],
    ["DELETE", `/api/admin/products/${ZERO_ID}`],
    ["GET", "/api/admin/shipping"],
    ["POST", "/api/admin/shipping"],
    ["PATCH", "/api/admin/shipping/does-not-exist"],
    ["POST", "/api/admin/uploads/products"],
  ];

  test("every admin endpoint answers 403 to a signed-in customer", async ({ page }) => {
    const failures: string[] = [];
    for (const [method, url] of adminEndpoints) {
      const res = await pageApi(page, method, url, method === "GET" || method === "DELETE" ? undefined : {});
      if (res.status !== 403) failures.push(`${method} ${url} → ${res.status}`);
    }
    expect(failures, "Admin endpoints reachable by a customer").toEqual([]);
  });
});
