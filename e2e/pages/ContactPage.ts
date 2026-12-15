import { type Locator, type Page } from "@playwright/test";

import { CUSTOMER } from "../utils/test-data";

export class ContactPage {
  readonly heading: Locator;
  readonly fullName: Locator;
  readonly email: Locator;
  readonly phone: Locator;
  readonly subject: Locator;
  readonly message: Locator;
  readonly honeypot: Locator;
  readonly submit: Locator;
  readonly status: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Contact Us", level: 1 });
    this.fullName = page.locator("#contact-fullName");
    this.email = page.locator("#contact-email");
    this.phone = page.locator("#contact-phone");
    this.subject = page.locator("#contact-subject");
    this.message = page.locator("#contact-message");
    this.honeypot = page.locator('input[name="website"]');
    this.submit = page.getByRole("button", { name: /Send message|Sending/ });
    this.status = page.locator("main form").getByRole("status");
  }

  async goto(locale: "en" | "ar" = "en") {
    await this.page.goto(`/${locale}/contact`);
  }

  error(field: "fullName" | "email" | "phone" | "subject" | "message"): Locator {
    return this.page.locator(`#error-${field}`);
  }

  async fillValid() {
    await this.fullName.fill(CUSTOMER.name);
    await this.email.fill(CUSTOMER.email);
    await this.phone.fill(CUSTOMER.phone);
    await this.subject.fill("Automated test - please ignore");
    await this.message.fill("This message was sent by the Playwright end-to-end suite.");
  }
}
