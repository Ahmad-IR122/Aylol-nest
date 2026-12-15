import { type Locator, type Page } from "@playwright/test";

export class HomePage {
  readonly heroHeading: Locator;
  readonly shopBoys: Locator;
  readonly shopGirls: Locator;
  readonly benefits: Locator;
  readonly featuredHeading: Locator;
  readonly newArrivalsHeading: Locator;
  readonly exploreCollection: Locator;
  readonly productCards: Locator;

  constructor(readonly page: Page) {
    this.heroHeading = page.getByRole("heading", { level: 1 });
    this.shopBoys = page.getByRole("link", { name: "Shop Boys" });
    this.shopGirls = page.getByRole("link", { name: "Shop Girls" });
    this.benefits = page.getByRole("region", { name: "Why shop with Aylol Nest" });
    this.featuredHeading = page.getByRole("heading", { name: "Featured Products" });
    this.newArrivalsHeading = page.getByRole("heading", { name: "New Arrivals", level: 2 });
    this.exploreCollection = page.getByRole("link", { name: "Explore Collection" });
    this.productCards = page.locator("main article");
  }

  async goto(locale: "en" | "ar" = "en") {
    await this.page.goto(`/${locale}`);
  }
}
