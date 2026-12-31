import { expect, test } from "../fixtures/test";

test.describe("Home page", () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
  });

  test("hero shows headline, description and image @smoke", async ({ page, home }) => {
    await expect(home.heroHeading).toHaveText(/Little Outfits,\s*Big Adventures\./);
    await expect(home.heroHeading).toContainText("Kids' Clothing for Boys and Girls");
    await expect(page.getByText("from newborn to 14 years")).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Two children holding hands in a field at sunset" }),
    ).toBeVisible();
  });

  test("hero CTAs link to the boys and girls collections", async ({ page, home }) => {
    await expect(home.shopBoys).toHaveAttribute("href", "/en/boys");
    await expect(home.shopGirls).toHaveAttribute("href", "/en/girls");

    await home.shopBoys.click();
    await expect(page).toHaveURL(/\/en\/boys$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Boys Clothing");
  });

  test("benefits section lists the four store promises", async ({ home }) => {
    await expect(home.benefits.getByRole("listitem")).toHaveCount(4);
    for (const title of ["Fast Support", "Fast Delivery", "Cash on Delivery", "Quality Products"]) {
      await expect(home.benefits.getByRole("heading", { name: title })).toBeVisible();
    }
  });

  test("featured and new-arrival product cards are complete", async ({ home }) => {
    await expect(home.featuredHeading).toBeVisible();
    await expect(home.newArrivalsHeading).toBeVisible();

    const cards = home.productCards;
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      await expect(card.getByRole("heading", { level: 3 })).not.toBeEmpty();
      await expect(card.getByText(/₪\d/).first()).toBeVisible();
      await expect(card.getByRole("img").first()).toHaveAttribute("alt", /.+/);
      await expect(card.locator('a[href*="/products/"]').first()).toBeVisible();
      await expect(card.getByRole("button", { name: /Add to Cart/ }).or(card.getByRole("link", { name: "Add to Cart" }))).toBeVisible();
    }
  });

  test("clicking a product card opens its detail page", async ({ page, home }) => {
    const card = home.productCards.first();
    const name = (await card.getByRole("heading", { level: 3 }).innerText()).trim();
    await card.locator('a[href*="/products/"]').first().click();
    await expect(page).toHaveURL(/\/en\/products\/[\w-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  });

  test("Explore Collection banner links to Explore", async ({ page, home }) => {
    await home.exploreCollection.click();
    await expect(page).toHaveURL(/\/en\/explore$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Explore");
  });
});
