import { expect, type Locator, type Page } from "@playwright/test";

export class Header {
  readonly root: Locator;
  readonly logo: Locator;
  readonly desktopNav: Locator;
  readonly themeToggle: Locator;
  readonly menuToggle: Locator;
  /** Present in the DOM on all sizes (hidden on phones), aria-label carries the count. */
  readonly bagLink: Locator;
  readonly signInLink: Locator;

  constructor(readonly page: Page) {
    this.root = page.getByRole("banner");
    this.logo = this.root.getByRole("img", { name: /Aylol Nest Logo|ايلول|أيلول/ }).first();
    this.desktopNav = this.root.getByRole("navigation").first();
    this.themeToggle = this.root.getByRole("button", { name: "Toggle theme" });
    this.menuToggle = this.root.getByRole("button", { name: "Toggle menu" });
    // Plain CSS on purpose: while the bag drawer (a modal) is open, Radix marks the
    // header aria-hidden, so getByRole("banner") would no longer find it.
    // On the bag page the language link also ends in /cart; hreflang tells them apart.
    this.bagLink = page.locator('header a[href$="/cart"][aria-label]:not([hreflang])').first();
    this.signInLink = this.root.getByRole("link", { name: /^(Sign In|تسجيل الدخول)$/ }).first();
  }

  navLink(name: string | RegExp): Locator {
    return this.desktopNav.getByRole("link", { name, exact: typeof name === "string" });
  }

  /** The language switch is a link whose label is in the *other* language. */
  languageSwitch(): Locator {
    return this.root.getByRole("link", { name: /التبديل إلى العربية|Switch to English/ });
  }

  async bagCount(): Promise<number> {
    const label = (await this.bagLink.getAttribute("aria-label")) ?? "";
    const match = label.match(/\((\d+)/);
    return match ? Number(match[1]) : 0;
  }

  async expectBagCount(count: number) {
    await expect(this.bagLink).toHaveAttribute("aria-label", new RegExp(`\\(${count} items?\\)`));
  }

  async isDark(): Promise<boolean> {
    return this.page.evaluate(() => document.documentElement.classList.contains("dark"));
  }
}
