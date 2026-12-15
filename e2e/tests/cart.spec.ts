import { expect, test } from "../fixtures/test";
import { CartPage } from "../pages/CartPage";
import { formatPrice, PRODUCT } from "../utils/test-data";

/**
 * Each test gets a fresh browser context = a fresh guest bag on the server,
 * so tests never see each other's items.
 */
test.describe("Bag drawer", () => {
  test.beforeEach(async ({ product }) => {
    await product.goto(PRODUCT.slug);
    await product.addVariantToCart(1);
    await product.viewBag.click();
  });

  test("lists the item with price and a checkout link", async ({ cart, product }) => {
    await cart.expectOpen();
    await expect(cart.dialog).toContainText("1 item");
    await expect(cart.item(PRODUCT.name)).toBeVisible();
    const unit = await product.priceValue();
    expect(await cart.subtotalValue()).toBeCloseTo(unit, 2);
    await expect(cart.checkout).toHaveAttribute("href", "/en/checkout");
    await expect(cart.dialog.getByText("Delivery is extra.")).toBeVisible();
  });

  test("quantity controls update line price and subtotal", async ({ cart, header, product }) => {
    const unit = await product.priceValue();
    await cart.increase(PRODUCT.name).click();
    await expect(cart.quantity(PRODUCT.name)).toHaveText("2");
    await expect(cart.item(PRODUCT.name)).toContainText(formatPrice(unit * 2));
    await expect(cart.subtotal).toContainText(formatPrice(unit * 2));
    await header.expectBagCount(2);

    await cart.decrease(PRODUCT.name).click();
    await expect(cart.quantity(PRODUCT.name)).toHaveText("1");
    await expect(cart.subtotal).toContainText(formatPrice(unit));
  });

  test("removing the last item shows the empty state", async ({ cart, header }) => {
    await cart.remove(PRODUCT.name).click();
    await expect(cart.emptyMessage).toBeVisible();
    await header.expectBagCount(0);
  });

  test("close button dismisses the drawer", async ({ cart }) => {
    await cart.close.click();
    await expect(cart.dialog).toBeHidden();
  });

  test("Escape key dismisses the drawer", async ({ page, cart }) => {
    await page.keyboard.press("Escape");
    await expect(cart.dialog).toBeHidden();
  });

  test("Checkout link opens the checkout page", async ({ page, cart, checkout }) => {
    await cart.checkout.click();
    await expect(page).toHaveURL(/\/en\/checkout$/);
    await expect(checkout.heading).toBeVisible();
  });
});

test.describe("Bag page (/cart)", () => {
  test("empty bag shows an empty state with a way back to shopping", async ({ page }) => {
    const bag = new CartPage(page);
    await bag.goto();
    await expect(bag.countText).toHaveText("No items yet");
    await expect(bag.emptyMessage).toBeVisible();
    await bag.continueShopping.click();
    await expect(page).toHaveURL(/\/en\/?$/);
  });

  test("bag survives a reload and shows unit + line prices", async ({ page, product }) => {
    await product.goto(PRODUCT.slug);
    const unit = await product.priceValue();
    await product.addVariantToCart(2);

    const bag = new CartPage(page);
    await bag.goto();
    await page.reload();
    await expect(bag.countText).toHaveText("2 items");
    await expect(bag.item(PRODUCT.name)).toContainText(`Unit price: ${formatPrice(unit)}`);
    await expect(bag.itemSubtotal(PRODUCT.name)).toHaveText(`Item subtotal: ${formatPrice(unit * 2)}`);
    expect(await bag.subtotalValue()).toBeCloseTo(unit * 2, 2);
  });

  test("quantity, remove and Clear cart work on the bag page", async ({ page, product, header }) => {
    page.on("dialog", (dialog) => dialog.accept());
    await product.goto(PRODUCT.slug);
    const unit = await product.priceValue();
    await product.addVariantToCart(1);

    const bag = new CartPage(page);
    await bag.goto();
    await bag.increase(PRODUCT.name).click();
    await expect(bag.quantity(PRODUCT.name)).toHaveText("2");
    await expect(bag.subtotal).toContainText(formatPrice(unit * 2));
    await header.expectBagCount(2);

    await bag.clearCart.click();
    await expect(bag.emptyMessage).toBeVisible();
    await header.expectBagCount(0);
  });

  test("product link in the bag opens the product page", async ({ page, product }) => {
    await product.goto(PRODUCT.slug);
    await product.addVariantToCart(1);
    const bag = new CartPage(page);
    await bag.goto();
    await bag.item(PRODUCT.name).getByRole("link", { name: PRODUCT.name }).last().click();
    await expect(page).toHaveURL(new RegExp(`/en/products/${PRODUCT.slug}$`));
  });

  test("bag is isolated between different visitors", async ({ browser, product }) => {
    await product.goto(PRODUCT.slug);
    await product.addVariantToCart(1);

    const other = await browser.newContext();
    const otherPage = await other.newPage();
    const bag = new CartPage(otherPage);
    await bag.goto();
    await expect(bag.countText).toHaveText("No items yet");
    await other.close();
  });
});
