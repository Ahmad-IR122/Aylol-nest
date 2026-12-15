import { expect, type Locator, type Page } from "@playwright/test";

import { CUSTOMER, parsePrice } from "../utils/test-data";

export class CheckoutPage {
  readonly heading: Locator;
  readonly backToBag: Locator;
  readonly fullName: Locator;
  readonly phone: Locator;
  readonly region: Locator;
  readonly city: Locator;
  readonly address: Locator;
  readonly notes: Locator;
  readonly summary: Locator;
  readonly summaryItems: Locator;
  readonly confirm: Locator;
  readonly validationError: Locator;
  readonly fieldErrors: Locator;
  readonly emptyCart: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Checkout", level: 1 });
    this.backToBag = page.getByRole("link", { name: "Back to bag" });
    this.fullName = page.getByRole("textbox", { name: "Full name" });
    this.phone = page.getByRole("textbox", { name: "Phone number" });
    this.region = page.getByRole("combobox", { name: "Shipping region" });
    this.city = page.getByRole("textbox", { name: "City" });
    this.address = page.getByRole("textbox", { name: "Detailed address" });
    this.notes = page.getByRole("textbox", { name: "Notes (optional)" });
    this.summary = page.getByRole("complementary").filter({ hasText: "Order summary" });
    this.summaryItems = this.summary.getByRole("listitem");
    this.confirm = page.getByRole("button", { name: "Confirm order" });
    this.validationError = page.getByText("Check the highlighted delivery details.");
    this.fieldErrors = page.getByText("Please check this field.");
    this.emptyCart = page.getByText("Your bag is empty. Add something lovely before checkout.");
  }

  async goto(locale: "en" | "ar" = "en") {
    await this.page.goto(`/${locale}/checkout`);
  }

  summaryRow(label: "Subtotal" | "Shipping" | "Estimated total"): Locator {
    return this.summary.getByText(label, { exact: true }).locator("..");
  }

  async rowValue(label: "Subtotal" | "Shipping" | "Estimated total"): Promise<number> {
    return parsePrice(await this.summaryRow(label).innerText());
  }

  async chooseRegion(name: string) {
    await this.region.click();
    await this.page.getByRole("option", { name: new RegExp(`^${name}\\b`) }).click();
    await expect(this.region).toContainText(name);
  }

  async fillDelivery(overrides: Partial<typeof CUSTOMER> = {}) {
    const data = { ...CUSTOMER, ...overrides };
    await this.fullName.fill(data.name);
    await this.phone.fill(data.phone);
    await this.city.fill(data.city);
    await this.address.fill(data.address);
    await this.notes.fill(data.notes);
  }
}
