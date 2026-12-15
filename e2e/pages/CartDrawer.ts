import { expect, type Locator, type Page } from "@playwright/test";

import { parsePrice } from "../utils/test-data";

/** The "Your bag" slide-over dialog. */
export class CartDrawer {
  readonly dialog: Locator;
  readonly close: Locator;
  readonly items: Locator;
  readonly subtotal: Locator;
  readonly checkout: Locator;
  readonly emptyMessage: Locator;
  readonly continueShopping: Locator;

  constructor(readonly page: Page) {
    this.dialog = page.getByRole("dialog", { name: "Your bag" });
    this.close = this.dialog.getByRole("button", { name: "Close bag" });
    this.items = this.dialog.getByRole("listitem");
    this.subtotal = this.dialog.getByText("Subtotal", { exact: true }).locator("..");
    this.checkout = this.dialog.getByRole("link", { name: "Checkout" });
    this.emptyMessage = this.dialog.getByText("A little room for something lovely.");
    this.continueShopping = this.dialog.getByRole("link", { name: "Continue shopping" });
  }

  item(name: string): Locator {
    return this.items.filter({ has: this.page.getByRole("button", { name: `Remove ${name}` }) });
  }

  increase(name: string) {
    return this.dialog.getByRole("button", { name: `Increase quantity for ${name}` });
  }

  decrease(name: string) {
    return this.dialog.getByRole("button", { name: `Decrease quantity for ${name}` });
  }

  remove(name: string) {
    return this.dialog.getByRole("button", { name: `Remove ${name}` });
  }

  quantity(name: string) {
    return this.item(name).getByLabel("Quantity", { exact: true });
  }

  async expectOpen() {
    await expect(this.dialog).toBeVisible();
  }

  async subtotalValue(): Promise<number> {
    return parsePrice(await this.subtotal.innerText());
  }

  /** Opens the drawer from anywhere by visiting /cart. */
  async openViaCartPage(locale: "en" | "ar" = "en") {
    await this.page.goto(`/${locale}/cart`);
  }
}
