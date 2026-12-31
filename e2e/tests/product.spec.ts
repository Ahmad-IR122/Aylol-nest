import { expect, test } from "../fixtures/test";
import { PRODUCT, SHIPPING_REGIONS } from "../utils/test-data";

test.describe("Product details page", () => {
  test.beforeEach(async ({ product }) => {
    await product.goto(PRODUCT.slug);
  });

  test("shows name, price, availability, description and image @smoke", async ({
    page,
    product,
  }) => {
    await expect(product.heading).toHaveText(PRODUCT.name);
    await expect(product.price).toHaveText(/^₪\d+(\.\d{2})?$/);
    expect(await product.priceValue()).toBeGreaterThan(0);
    await expect(page.getByText("ILS", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: `Product images for ${PRODUCT.name}` })).toBeVisible();
    await expect(page.getByText("Cash on delivery").first()).toBeVisible();
  });

  test("breadcrumb links back home", async ({ page, product }) => {
    await expect(product.breadcrumb).toContainText(PRODUCT.name);
    await expect(product.breadcrumb.getByRole("link", { name: "Newborn Clothing" })).toHaveAttribute(
      "href",
      "/en/babies",
    );
    await product.breadcrumb.getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL(/\/en\/?$/);
  });

  test("buying is blocked until a size and colour are chosen", async ({ page, product }) => {
    await expect(product.addToCart).toBeDisabled();
    await expect(product.buyNow).toBeDisabled();
    await expect(product.increase).toBeDisabled();
    await expect(page.getByText("Choose a size and color.")).toBeVisible();
    await expect(page.getByText("Choose a size to see its available colors.")).toBeVisible();

    // Colours stay disabled until a size is picked.
    const colorCount = await product.colorButtons().count();
    for (let i = 0; i < colorCount; i++) {
      await expect(product.colorButtons().nth(i)).toBeDisabled();
    }
  });

  test("choosing a variant enables buying and shows stock", async ({ page, product }) => {
    const { size, color } = await product.selectFirstAvailableVariant();
    expect(size).not.toBe("");
    expect(color).not.toBe("");
    await expect(product.addToCart).toBeEnabled();
    await expect(product.buyNow).toBeEnabled();
    await expect(page.getByText(/\d+ items? available/)).toBeVisible();
  });

  test("only one size can be selected at a time", async ({ product }) => {
    const sizes = product.sizeButtons();
    test.skip((await sizes.count()) < 2, "Product has a single size");
    await sizes.nth(0).click();
    await expect(sizes.nth(0)).toHaveAttribute("aria-pressed", "true");
    await sizes.nth(1).click();
    await expect(sizes.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(sizes.nth(0)).toHaveAttribute("aria-pressed", "false");
  });

  test("quantity stepper respects the lower bound and stock", async ({ page, product }) => {
    await product.selectFirstAvailableVariant();
    await expect(product.quantityValue).toHaveText("1");
    await expect(product.decrease).toBeDisabled();

    await product.increase.click();
    await expect(product.quantityValue).toHaveText("2");
    await expect(product.decrease).toBeEnabled();

    await product.decrease.click();
    await expect(product.quantityValue).toHaveText("1");
    await expect(product.decrease).toBeDisabled();

    // Can never exceed the stock shown.
    const stockText = await page.getByText(/\d+ items? available/).innerText();
    const stock = Number(stockText.match(/\d+/)![0]);
    test.skip(stock > 30, "Stock too large to walk to the limit quickly");
    await product.setQuantity(stock);
    await expect(product.increase).toBeDisabled();
  });

  test("Add to Cart updates the bag badge and offers to view the bag", async ({
    header,
    product,
    cart,
  }) => {
    await header.expectBagCount(0);
    const { size, color } = await product.addVariantToCart(2);
    await header.expectBagCount(2);

    await product.viewBag.click();
    await cart.expectOpen();
    const line = cart.item(PRODUCT.name);
    await expect(line).toContainText(`${size} · ${color}`);
    await expect(cart.quantity(PRODUCT.name)).toHaveText("2");
  });

  test("Buy Now adds the item and goes straight to checkout", async ({ page, product, checkout }) => {
    await product.selectFirstAvailableVariant();
    await product.buyNow.click();
    await expect(page).toHaveURL(/\/en\/checkout$/);
    await expect(checkout.heading).toBeVisible();
    await expect(checkout.summaryItems.filter({ hasText: PRODUCT.name })).toBeVisible();
  });

  test("details accordion shows description and delivery fees", async ({ page, product }) => {
    const details = product.detailsSection;
    await expect(details.getByText("Description")).toBeVisible();
    // The delivery section may start open or closed; open it only if needed.
    const firstTerm = details.getByRole("term").first();
    if (!(await firstTerm.isVisible())) await details.getByText("Delivery & payment").click();
    for (const region of SHIPPING_REGIONS) {
      await expect(details.getByRole("term").filter({ hasText: region.name })).toBeVisible();
    }
    await expect(details.getByRole("definition").first()).toHaveText(/^₪\d/);
    void page;
  });

  test("related products are shown and exclude the current product", async ({ page, product }) => {
    const related = product.relatedSection.getByRole("article");
    await expect(related.first()).toBeVisible();
    const names = await related.getByRole("heading", { level: 3 }).allInnerTexts();
    expect(names).not.toContain(PRODUCT.name);

    await related.first().locator('a[href*="/products/"]').first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(names[0]);
  });
});
