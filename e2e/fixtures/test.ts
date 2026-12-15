import { test as base, expect, type ConsoleMessage } from "@playwright/test";

import { CartDrawer } from "../pages/CartDrawer";
import { CheckoutPage } from "../pages/CheckoutPage";
import { ContactPage } from "../pages/ContactPage";
import { Header } from "../pages/Header";
import { HomePage } from "../pages/HomePage";
import { ProductPage } from "../pages/ProductPage";

/** Console noise that is expected and not a product bug. */
const IGNORED_CONSOLE = [
  /Clerk has been loaded with development keys/i,
  /Failed to load resource: the server responded with a status of 40[134]/i,
  /Download the React DevTools/i,
  /\[Fast Refresh\]/i,
];

type Fixtures = {
  header: Header;
  home: HomePage;
  product: ProductPage;
  cart: CartDrawer;
  checkout: CheckoutPage;
  contact: ContactPage;
  /** Console errors and uncaught exceptions collected during the test. */
  consoleErrors: string[];
};

export const test = base.extend<Fixtures>({
  header: async ({ page }, use) => use(new Header(page)),
  home: async ({ page }, use) => use(new HomePage(page)),
  product: async ({ page }, use) => use(new ProductPage(page)),
  cart: async ({ page }, use) => use(new CartDrawer(page)),
  checkout: async ({ page }, use) => use(new CheckoutPage(page)),
  contact: async ({ page }, use) => use(new ContactPage(page)),

  consoleErrors: async ({ page }, use) => {
    const errors: string[] = [];
    const onConsole = (msg: ConsoleMessage) => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      if (!IGNORED_CONSOLE.some((re) => re.test(text))) errors.push(text);
    };
    page.on("console", onConsole);
    page.on("pageerror", (err) => errors.push(`Uncaught: ${err.message}`));
    await use(errors);
    page.off("console", onConsole);
  },
});

export { expect };
