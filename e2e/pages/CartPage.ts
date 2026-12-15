import { expect, type Locator, type Page } from "@playwright/test";

import { parsePrice } from "../utils/test-data";

/** The full-page bag at /{locale}/cart. */
export class CartPage {
  readonly heading: Locator;
  readonly countText: Locator;
  readonly itemsRegion: Locator;
  readonly items: Locator;
  readonly clearCart: Locator;
  readonly summary: Locator;
  readonly subtotal: Locator;
  readonly checkout: Locator;
  readonly continueShopping: Locator;
  readonly emptyMessage: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Your bag", level: 1 });
    this.countText = page.locator("main").getByText(/^(No items yet|\d+ items?)$/);
    this.itemsRegion = page.getByRole("region", { name: "Your bag" });
    this.items = this.itemsRegion.getByRole("article");
    this.clearCart = page.getByRole("button", { name: "Clear cart" });
    this.summary = page.locator("main").getByRole("complementary");
    this.subtotal = this.summary.getByText("Subtotal", { exact: true }).locator("..");
    this.checkout = page.locator("main").getByRole("link", { name: "Checkout" });
    this.continueShopping = page.locator("main").getByRole("link", { name: "Continue shopping" });
    this.emptyMessage = page.getByText("A little room for something lovely.");
  }

  async goto(locale: "en" | "ar" = "en") {
    await this.page.goto(`/${locale}/cart`);
    await expect(this.heading).toBeVisible();
    // Wait until the client has finished re-checking prices and stock.
    await expect(this.page.getByText("Checking current prices and availability…")).toBeHidden({
      timeout: 15_000,
    });
  }

  item(name: string): Locator {
    return this.items.filter({ has: this.page.getByRole("button", { name: `Remove ${name}` }) });
  }

  increase(name: string) {
    return this.page.getByRole("button", { name: `Increase quantity for ${name}` });
  }

  decrease(name: string) {
    return this.page.getByRole("button", { name: `Decrease quantity for ${name}` });
  }

  remove(name: string) {
    return this.page.getByRole("button", { name: `Remove ${name}` });
  }

  quantity(name: string) {
    return this.item(name).getByLabel("Quantity", { exact: true });
  }

  itemSubtotal(name: string) {
    return this.item(name).getByText(/^Item subtotal:/);
  }

  async subtotalValue(): Promise<number> {
    return parsePrice(await this.subtotal.innerText());
  }
}
