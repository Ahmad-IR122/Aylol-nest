import { expect, type Locator, type Page } from "@playwright/test";

export class ProductPage {
  readonly heading: Locator;
  readonly breadcrumb: Locator;
  readonly price: Locator;
  readonly sizeGroup: Locator;
  readonly colorGroup: Locator;
  readonly quantityGroup: Locator;
  readonly quantityValue: Locator;
  readonly increase: Locator;
  readonly decrease: Locator;
  readonly addToCart: Locator;
  readonly buyNow: Locator;
  readonly addedMessage: Locator;
  readonly viewBag: Locator;
  readonly relatedSection: Locator;
  readonly detailsSection: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1 });
    this.breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    this.price = page.locator("main").getByText(/^₪[\d,.]+$/).first();
    this.sizeGroup = page.getByRole("group", { name: "Size" });
    this.colorGroup = page.getByRole("group", { name: "Color" });
    this.quantityGroup = page.getByRole("group", { name: "Quantity" });
    this.quantityValue = this.quantityGroup.getByRole("status");
    this.increase = page.getByRole("button", { name: "Increase quantity", exact: true });
    this.decrease = page.getByRole("button", { name: "Decrease quantity", exact: true });
    this.addToCart = page.getByRole("button", { name: "Add to Cart", exact: true });
    this.buyNow = page.getByRole("button", { name: "Buy Now", exact: true });
    this.addedMessage = page.getByText("Added to your bag.");
    this.viewBag = page.getByRole("button", { name: "View bag" });
    this.relatedSection = page.getByRole("region", { name: "You May Also Like" });
    this.detailsSection = page.getByRole("region", { name: "The little details" });
  }

  async goto(slug: string, locale: "en" | "ar" = "en") {
    await this.page.goto(`/${locale}/products/${slug}`);
    await expect(this.heading).toBeVisible();
  }

  sizeButtons(): Locator {
    return this.sizeGroup.getByRole("button");
  }

  colorButtons(): Locator {
    return this.colorGroup.getByRole("button");
  }

  /**
   * Picks the first size that has at least one available colour, then that colour.
   * Returns the chosen labels, e.g. { size: "0-3M", color: "Navy" }.
   */
  async selectFirstAvailableVariant(): Promise<{ size: string; color: string }> {
    const sizes = this.sizeButtons();
    await expect(sizes.first()).toBeVisible();
    const count = await sizes.count();
    for (let i = 0; i < count; i++) {
      const size = sizes.nth(i);
      if (await size.isDisabled()) continue;
      await size.click();
      await expect(size).toHaveAttribute("aria-pressed", "true");
      const colors = this.colorButtons();
      const colorCount = await colors.count();
      for (let j = 0; j < colorCount; j++) {
        const color = colors.nth(j);
        if (await color.isEnabled()) {
          await color.click();
          await expect(color).toHaveAttribute("aria-pressed", "true");
          await expect(this.addToCart).toBeEnabled();
          return {
            size: (await size.innerText()).trim(),
            color: (await color.innerText()).trim(),
          };
        }
      }
    }
    throw new Error("No in-stock size/colour combination found on this product");
  }

  async quantity(): Promise<number> {
    return Number((await this.quantityValue.innerText()).trim());
  }

  async setQuantity(target: number) {
    while ((await this.quantity()) < target) {
      const before = await this.quantity();
      await this.increase.click();
      await expect(this.quantityValue).toHaveText(String(before + 1));
    }
  }

  async priceValue(): Promise<number> {
    const text = await this.price.innerText();
    return Number(text.replace(/[^\d.]/g, ""));
  }

  /** Full flow: choose variant, quantity, add, wait for confirmation. */
  async addVariantToCart(quantity = 1) {
    const variant = await this.selectFirstAvailableVariant();
    await this.setQuantity(quantity);
    await this.addToCart.click();
    await expect(this.addedMessage).toBeVisible();
    return variant;
  }
}
