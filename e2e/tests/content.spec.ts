import { expect, test } from "../fixtures/test";

test.describe("FAQ page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en/faq");
  });

  const questions = [
    "Where can I view my orders?",
    "Where do you deliver?",
    "What are the shipping fees?",
    "Which payment methods do you accept?",
    "What sizes are available?",
    "What is your returns and exchanges policy?",
    "How can I check orders in my account?",
  ];

  test("lists all questions collapsed by default", async ({ page }) => {
    for (const q of questions) await expect(page.getByText(q, { exact: true })).toBeVisible();
    await expect(page.locator("main details[open]")).toHaveCount(0);
  });

  test("expanding a question reveals its answer and collapsing hides it", async ({ page }) => {
    const answer = page.getByText("We deliver to the West Bank, Jerusalem, and 48 Areas.");
    await expect(answer).toBeHidden();
    await page.getByText("Where do you deliver?").click();
    await expect(answer).toBeVisible();
    await page.getByText("Where do you deliver?").click();
    await expect(answer).toBeHidden();
  });

  test("shipping fees answer is loaded live from the API", async ({ page, request }) => {
    const { regions } = await (await request.get("/api/shipping")).json();
    await page.getByText("What are the shipping fees?").click();
    const answer = page.locator("main details[open]");
    for (const r of regions.filter((x: { isActive: boolean }) => x.isActive)) {
      await expect(answer).toContainText(r.name.en);
    }
  });

  test("payment and size answers are correct", async ({ page }) => {
    await page.getByText("Which payment methods do you accept?").click();
    await expect(page.getByText("Cash on Delivery is the available payment method.")).toBeVisible();
    await page.getByText("What sizes are available?").click();
    await expect(page.getByText(/Sizes range from newborn to 14 years/)).toBeVisible();
  });

  test("answer links go to orders and exchange policy", async ({ page }) => {
    await page.getByText("What is your returns and exchanges policy?").click();
    await page.getByRole("link", { name: "Exchange policy" }).click();
    await expect(page).toHaveURL(/\/en\/exchange-policy$/);

    await page.goto("/en/faq");
    await page.getByText("Where can I view my orders?").click();
    await expect(page.getByRole("link", { name: "My Orders" }).first()).toHaveAttribute("href", "/en/orders");
  });
});

test.describe("Exchange policy page", () => {
  test("explains the process and links to contact", async ({ page }) => {
    await page.goto("/en/exchange-policy");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Exchange policy");
    await expect(page.getByText(/order number, item name, requested size/)).toBeVisible();
    await page.getByRole("link", { name: "Contact us to request an exchange" }).click();
    await expect(page).toHaveURL(/\/en\/contact$/);
  });
});
