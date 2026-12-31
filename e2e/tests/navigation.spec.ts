import { expect, test } from "../fixtures/test";

test.describe("Header navigation (desktop)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en");
  });

  const links = [
    { name: "Explore", url: /\/en\/explore$/, h1: "Explore" },
    { name: "Boys", url: /\/en\/boys$/, h1: "Boys Clothing" },
    { name: "Girls", url: /\/en\/girls$/, h1: "Girls Clothing" },
    { name: "Babies", url: /\/en\/babies$/, h1: "Newborn Clothing" },
  ];

  for (const link of links) {
    test(`"${link.name}" link opens its page and is marked current`, async ({ page, header }) => {
      await header.navLink(link.name).click();
      await expect(page).toHaveURL(link.url);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(link.h1);
      await expect(header.navLink(link.name)).toHaveAttribute("aria-current", "page");
    });
  }

  test("Home link and logo return to the home page", async ({ page, header }) => {
    await header.navLink("Boys").click();
    await expect(page).toHaveURL(/\/en\/boys$/);

    await header.navLink("Home").click();
    await expect(page).toHaveURL(/\/en\/?$/);

    await header.navLink("Girls").click();
    await header.logo.click();
    await expect(page).toHaveURL(/\/en\/?$/);
  });

  test("bag icon opens the bag page", async ({ page, header }) => {
    await header.expectBagCount(0);
    await header.bagLink.click();
    await expect(page).toHaveURL(/\/en\/cart$/);
    await expect(page.getByRole("heading", { name: "Your bag", level: 1 })).toBeVisible();
  });

  test("Sign In link opens the sign-in page", async ({ page, header }) => {
    await header.signInLink.click();
    await expect(page).toHaveURL(/\/en\/sign-in/);
  });
});

test.describe("Footer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en");
  });

  const internal = [
    { name: "Girls", url: /\/en\/girls$/ },
    { name: "Boys", url: /\/en\/boys$/ },
    { name: "Babies", url: /\/en\/babies$/ },
    { name: "New Arrivals", url: /\/en\/new-arrivals$/ },
    { name: "Contact Us", url: /\/en\/contact$/ },
    { name: "FAQs", url: /\/en\/faq$/ },
    { name: "Returns & Refunds", url: /\/en\/exchange-policy$/ },
  ];

  for (const link of internal) {
    test(`footer "${link.name}" link works`, async ({ page }) => {
      const footer = page.getByRole("contentinfo");
      await footer.getByRole("link", { name: link.name, exact: true }).click();
      await expect(page).toHaveURL(link.url);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });
  }

  test("social links point to the right networks", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Instagram" })).toHaveAttribute(
      "href",
      /instagram\.com\/aylol\.nest/,
    );
    await expect(footer.getByRole("link", { name: "Facebook" })).toHaveAttribute("href", /facebook\.com/);
    await expect(footer.getByRole("link", { name: "TikTok" })).toHaveAttribute("href", /tiktok\.com/);
  });

  test("contact details and copyright are shown", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByText("support@aylolnest.com")).toBeVisible();
    await expect(footer.getByText("+970 59 123 4567")).toBeVisible();
    await expect(footer.getByText("Jenin-Palestine")).toBeVisible();
    await expect(footer.getByText(/© \d{4} Aylol Nest\. All rights reserved\./)).toBeVisible();
  });
});

test.describe("Error and fallback pages", () => {
  test("unknown product shows a 404 'Product not found' page", async ({ page }) => {
    const response = await page.goto("/en/products/this-product-does-not-exist-e2e");
    expect(response?.status()).toBe(404);
    await expect(page.getByText("Product not found")).toBeVisible();
    await page.getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL(/\/en\/?$/);
  });

  test("unknown storefront URL shows the Coming Soon page", async ({ page }) => {
    await page.goto("/en/this-page-does-not-exist-e2e");
    await expect(page.getByRole("heading", { name: "Coming Soon" })).toBeVisible();
    await page.getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL(/\/en\/?$/);
  });

  // Finding: unknown URLs answer HTTP 200 (soft 404), which search engines index.
  // Flip to `test` once the catch-all route returns notFound().
  test.fixme("unknown storefront URL returns HTTP 404", async ({ page }) => {
    const response = await page.goto("/en/this-page-does-not-exist-e2e");
    expect(response?.status()).toBe(404);
  });
});
