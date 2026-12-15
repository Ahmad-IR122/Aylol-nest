import { expect, test } from "../fixtures/test";

/**
 * The contact form POST is mocked so the suite never emails the shop.
 * Only the "real submit" test talks to the server and it is opt-in.
 */
test.describe("Contact page", () => {
  test.beforeEach(async ({ contact }) => {
    await contact.goto();
    await expect(contact.heading).toBeVisible();
  });

  test("form has all fields, required markers and a hidden honeypot", async ({ page, contact }) => {
    await expect(page.getByText("Send a message")).toBeVisible();
    for (const field of [contact.fullName, contact.email, contact.subject, contact.message]) {
      await expect(field).toBeVisible();
      await expect(field).toHaveAttribute("required", "");
    }
    await expect(contact.phone).toBeVisible();
    await expect(contact.phone).not.toHaveAttribute("required", "");
    await expect(contact.email).toHaveAttribute("type", "email");
    await expect(contact.honeypot).toBeHidden();
  });

  test("submitting an empty form shows every validation message", async ({ page, contact }) => {
    let posted = 0;
    await page.route("**/api/contact", (route) => {
      posted++;
      return route.abort();
    });
    await contact.submit.click();
    await expect(contact.error("fullName")).toHaveText("Enter your full name (up to 120 characters).");
    await expect(contact.error("email")).toHaveText("Enter a valid email address.");
    await expect(contact.error("subject")).toHaveText("Enter a subject (up to 150 characters).");
    await expect(contact.error("message")).toHaveText("Enter a message between 10 and 3,000 characters.");
    await expect(contact.error("phone")).toHaveCount(0);
    await expect(contact.fullName).toHaveAttribute("aria-invalid", "true");
    expect(posted).toBe(0);
  });

  const invalid = [
    { field: "email" as const, value: "not-an-email" },
    { field: "message" as const, value: "too short" },
    { field: "phone" as const, value: "abc" },
  ];
  for (const { field, value } of invalid) {
    test(`rejects an invalid ${field}`, async ({ page, contact }) => {
      await page.route("**/api/contact", (route) => route.abort());
      await contact.fillValid();
      await contact[field].fill(value);
      await contact.submit.click();
      await expect(contact.error(field)).toBeVisible();
    });
  }

  test("successful send shows confirmation and clears the form (mocked)", async ({ page, contact }) => {
    let body: Record<string, unknown> | undefined;
    await page.route("**/api/contact", async (route) => {
      body = route.request().postDataJSON();
      await route.fulfill({ status: 201, json: { ok: true } });
    });
    await contact.fillValid();
    await contact.submit.click();

    await expect(contact.status).toHaveText("Your message was sent successfully.");
    await expect(contact.fullName).toHaveValue("");
    await expect(contact.message).toHaveValue("");
    expect(body).toMatchObject({ email: "e2e-tests@example.com", website: "" });
    expect(String(body?.submissionKey)).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("rate limiting shows a specific message (mocked 429)", async ({ page, contact }) => {
    await page.route("**/api/contact", (route) =>
      route.fulfill({ status: 429, json: { code: "rateLimited" } }),
    );
    await contact.fillValid();
    await contact.submit.click();
    await expect(contact.status).toHaveText("Too many messages. Please try again later.");
  });

  test("server error keeps the user's text (mocked 500)", async ({ page, contact }) => {
    await page.route("**/api/contact", (route) => route.fulfill({ status: 500, json: { code: "error" } }));
    await contact.fillValid();
    await contact.submit.click();
    await expect(contact.status).toHaveText("We could not send your message. Please try again.");
    await expect(contact.message).not.toHaveValue("");
  });

  test("server-side field errors are highlighted (mocked 400)", async ({ page, contact }) => {
    await page.route("**/api/contact", (route) =>
      route.fulfill({ status: 400, json: { code: "invalidFields", fields: ["email"] } }),
    );
    await contact.fillValid();
    await contact.submit.click();
    await expect(contact.error("email")).toBeVisible();
  });

  test("sends a real message (opt-in)", async ({ contact }) => {
    test.skip(!process.env.E2E_SEND_REAL_CONTACT, "Set E2E_SEND_REAL_CONTACT=1 to send a real message");
    await contact.fillValid();
    await contact.submit.click();
    await expect(contact.status).toHaveText("Your message was sent successfully.");
  });
});
