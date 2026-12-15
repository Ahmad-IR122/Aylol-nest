import { expect, test } from "../fixtures/test";
import { formatPrice, PRODUCT, SHIPPING_REGIONS } from "../utils/test-data";

/**
 * Checkout tests run against production, so by default the final POST to
 * /api/checkout is intercepted and mocked: no real orders are created.
 * Set E2E_PLACE_REAL_ORDER=1 to run the single real-order test (staging only!).
 */
test.describe("Checkout", () => {
  test("empty bag cannot check out", async ({ checkout }) => {
    await checkout.goto();
    await expect(checkout.emptyCart).toBeVisible();
  });

  test.describe("with an item in the bag", () => {
    let unitPrice = 0;

    test.beforeEach(async ({ product, checkout }) => {
      await product.goto(PRODUCT.slug);
      unitPrice = await product.priceValue();
      await product.addVariantToCart(2);
      await checkout.goto();
      await expect(checkout.heading).toBeVisible();
    });

    test("shows the delivery form, payment method and order summary @smoke", async ({
      page,
      checkout,
    }) => {
      for (const field of [checkout.fullName, checkout.phone, checkout.city, checkout.address]) {
        await expect(field).toBeVisible();
        await expect(field).toHaveAttribute("required", "");
      }
      await expect(checkout.notes).toBeVisible();
      await expect(checkout.region).toContainText("Choose a region");
      await expect(page.getByRole("heading", { name: "Payment method" })).toBeVisible();
      await expect(page.getByText("Pay when your order arrives.")).toBeVisible();

      await expect(checkout.summaryItems.filter({ hasText: PRODUCT.name })).toContainText("Qty 2");
      expect(await checkout.rowValue("Subtotal")).toBeCloseTo(unitPrice * 2, 2);
      await expect(checkout.summaryRow("Shipping")).toContainText("Choose a region");
      await expect(checkout.confirm).toBeDisabled();
    });

    test("region list matches the shipping API", async ({ page, checkout, request }) => {
      const api = await (await request.get("/api/shipping")).json();
      const active = (api.regions as { name: { en: string }; shippingFee: number; isActive: boolean }[]).filter(
        (r) => r.isActive,
      );
      await checkout.region.click();
      const options = page.getByRole("option");
      await expect(options).toHaveCount(active.length);
      for (const region of active) {
        await expect(
          page.getByRole("option", { name: `${region.name.en} · ${formatPrice(region.shippingFee)}` }),
        ).toBeVisible();
      }
      await page.keyboard.press("Escape");
    });

    for (const region of SHIPPING_REGIONS) {
      test(`choosing ${region.name} adds ${formatPrice(region.fee)} shipping to the total`, async ({
        checkout,
      }) => {
        await checkout.chooseRegion(region.name);
        await expect(checkout.summaryRow("Shipping")).toContainText(formatPrice(region.fee));
        const subtotal = await checkout.rowValue("Subtotal");
        await expect(checkout.summaryRow("Estimated total")).toContainText(
          formatPrice(subtotal + region.fee),
        );
        await expect(checkout.confirm).toBeEnabled();
      });
    }

    test("empty required fields are flagged and nothing is sent", async ({ page, checkout }) => {
      let posted = 0;
      await page.route("**/api/checkout", (route) => {
        posted++;
        return route.abort();
      });
      await checkout.chooseRegion("West Bank");
      await checkout.confirm.click();

      await expect(checkout.validationError).toBeVisible();
      await expect(checkout.fieldErrors.first()).toBeVisible();
      for (const field of [checkout.fullName, checkout.phone, checkout.city, checkout.address]) {
        await expect(field).toHaveAttribute("aria-invalid", "true");
      }
      expect(posted).toBe(0);
      await expect(page).toHaveURL(/\/en\/checkout$/);
    });

    test("an invalid phone number is rejected client-side", async ({ page, checkout }) => {
      let posted = 0;
      await page.route("**/api/checkout", (route) => {
        posted++;
        return route.abort();
      });
      await checkout.chooseRegion("West Bank");
      await checkout.fillDelivery({ phone: "abc" });
      await checkout.confirm.click();

      await expect(checkout.phone).toHaveAttribute("aria-invalid", "true");
      await expect(checkout.fullName).not.toHaveAttribute("aria-invalid", "true");
      expect(posted).toBe(0);
    });

    test("typing in a flagged field clears its error", async ({ checkout }) => {
      await checkout.chooseRegion("West Bank");
      await checkout.confirm.click();
      await expect(checkout.fullName).toHaveAttribute("aria-invalid", "true");
      await checkout.fullName.fill("Someone");
      await expect(checkout.fullName).not.toHaveAttribute("aria-invalid", "true");
    });

    test("sends a well-formed order request and opens the confirmation page (mocked)", async ({
      page,
      checkout,
    }) => {
      const fakeOrderId = "a".repeat(24);
      let body: Record<string, unknown> | undefined;
      let headers: Record<string, string> = {};
      await page.route("**/api/checkout", async (route) => {
        body = route.request().postDataJSON();
        headers = route.request().headers();
        await route.fulfill({
          status: 201,
          json: { orderId: fakeOrderId, orderNumber: "AN-E2E-0001" },
        });
      });

      await checkout.chooseRegion("Jerusalem");
      await checkout.fillDelivery();
      await checkout.confirm.click();

      await expect(page).toHaveURL(new RegExp(`/checkout/confirmation/${fakeOrderId}`));
      expect(headers["idempotency-key"]).toMatch(
        /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i,
      );
      expect(body).toMatchObject({
        customerName: "Playwright Test Customer",
        phone: "+970 59 000 0000",
        region: "jerusalem",
        city: "Jenin",
      });
    });

    test("server-side field errors are shown on the form (mocked 400)", async ({ page, checkout }) => {
      await page.route("**/api/checkout", (route) =>
        route.fulfill({
          status: 400,
          json: { message: "Invalid checkout input", errors: [{ path: "address", message: "bad" }] },
        }),
      );
      await checkout.chooseRegion("West Bank");
      await checkout.fillDelivery();
      await checkout.confirm.click();

      await expect(checkout.validationError).toBeVisible();
      await expect(checkout.address).toHaveAttribute("aria-invalid", "true");
      await expect(page).toHaveURL(/\/en\/checkout$/);
    });

    test("an expired session redirects to sign-in (mocked 401)", async ({ page, checkout }) => {
      await page.route("**/api/checkout", (route) =>
        route.fulfill({ status: 401, json: { message: "Authentication required" } }),
      );
      await checkout.chooseRegion("West Bank");
      await checkout.fillDelivery();
      await checkout.confirm.click();
      await expect(page).toHaveURL(/\/en\/sign-in\?returnTo=%2Fen%2Fcheckout/);
    });

    test("a server error locks the form and a safe retry reuses the same idempotency key (mocked 500 → 201)", async ({
      page,
      checkout,
    }) => {
      const keys: string[] = [];
      await page.route("**/api/checkout", async (route) => {
        keys.push(route.request().headers()["idempotency-key"]);
        if (keys.length === 1) {
          await route.fulfill({ status: 500, json: { message: "Internal server error" } });
        } else {
          await route.fulfill({ status: 201, json: { orderId: "b".repeat(24), orderNumber: "AN-E2E-0002" } });
        }
      });
      await checkout.chooseRegion("West Bank");
      await checkout.fillDelivery();
      await checkout.confirm.click();

      await expect(page).toHaveURL(/\/en\/checkout$/);
      await expect(page.getByRole("alert").filter({ hasText: "We could not confirm the order right now." })).toBeVisible();
      await expect(page.getByText(/retry safely with the same request/)).toBeVisible();
      // Details are frozen so the retry is identical.
      await expect(checkout.fullName).toBeDisabled();

      await page.getByRole("button", { name: "Check order again" }).click();
      await expect(page).toHaveURL(new RegExp(`/checkout/confirmation/${"b".repeat(24)}`));
      expect(keys).toHaveLength(2);
      expect(keys[1]).toBe(keys[0]);
    });

    test("Back to bag returns to the bag", async ({ page, checkout }) => {
      await checkout.backToBag.click();
      await expect(page).toHaveURL(/\/en\/cart$/);
    });
  });

  test("places a REAL order end-to-end (opt-in)", async ({ page, product, checkout }) => {
    test.skip(!process.env.E2E_PLACE_REAL_ORDER, "Set E2E_PLACE_REAL_ORDER=1 to create a real order");
    await product.goto(PRODUCT.slug);
    await product.addVariantToCart(1);
    await checkout.goto();
    await checkout.chooseRegion("West Bank");
    await checkout.fillDelivery();
    await checkout.confirm.click();
    await expect(page).toHaveURL(/\/checkout\/confirmation\/[a-f\d]{24}/, { timeout: 30_000 });
  });
});
