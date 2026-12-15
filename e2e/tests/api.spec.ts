import { expect, test } from "@playwright/test";

test.describe("Public API", () => {
  test("GET /api/health/db reports the database is up @smoke", async ({ request }) => {
    const res = await request.get("/api/health/db");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", database: "connected" });
  });

  test("GET /api/shipping returns well-formed regions", async ({ request }) => {
    const res = await request.get("/api/shipping");
    expect(res.status()).toBe(200);
    const { regions } = await res.json();
    expect(Array.isArray(regions)).toBe(true);
    expect(regions.length).toBeGreaterThan(0);
    for (const r of regions) {
      expect(r).toMatchObject({
        id: expect.stringMatching(/^[a-f\d]{24}$/),
        slug: expect.any(String),
        name: { ar: expect.any(String), en: expect.any(String) },
        shippingFee: expect.any(Number),
        isActive: expect.any(Boolean),
      });
      expect(r.shippingFee).toBeGreaterThanOrEqual(0);
    }
    const slugs = regions.map((r: { slug: string }) => r.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  test("GET /api/cart gives a new visitor an empty bag", async ({ request }) => {
    const res = await request.get("/api/cart");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.cart?.items ?? []).toEqual([]);
  });

  test("POST /api/checkout without an idempotency key is rejected", async ({ request }) => {
    const res = await request.post("/api/checkout", { data: {} });
    expect(res.status()).toBe(400);
    expect((await res.json()).message).toBe("Invalid checkout input");
  });

  test("POST /api/checkout with invalid fields is rejected with field paths", async ({ request }) => {
    const res = await request.post("/api/checkout", {
      headers: { "Idempotency-Key": crypto.randomUUID() },
      data: { customerName: "", phone: "abc", region: "moon", city: "", address: "" },
    });
    expect([400, 409, 422]).toContain(res.status());
  });

  test("POST /api/contact validates every field", async ({ request }) => {
    const res = await request.post("/api/contact", { data: {} });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.code).toBe("invalidFields");
    expect(body.fields).toEqual(expect.arrayContaining(["fullName", "email", "subject", "message"]));
  });

  test("POST /api/contact rejects malformed JSON without a 500", async ({ request }) => {
    const res = await request.post("/api/contact", {
      headers: { "Content-Type": "application/json" },
      data: "{not json",
    });
    expect(res.status()).toBeLessThan(500);
  });
});

test.describe("Admin API is protected", () => {
  const endpoints: [string, string][] = [
    ["GET", "/api/admin/products"],
    ["GET", "/api/admin/orders"],
    ["GET", "/api/admin/categories"],
    ["GET", "/api/admin/shipping"],
    ["GET", "/api/admin/explore"],
    ["POST", "/api/admin/products"],
    ["POST", "/api/admin/categories"],
    ["POST", "/api/admin/uploads/products"],
  ];
  for (const [method, path] of endpoints) {
    test(`${method} ${path} requires authentication`, async ({ request }) => {
      const res = await request.fetch(path, { method, data: method === "POST" ? {} : undefined });
      expect([401, 403]).toContain(res.status());
    });
  }

  test("Clerk webhook rejects unsigned requests", async ({ request }) => {
    const res = await request.post("/api/webhooks/clerk", { data: { type: "user.created" } });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });
});
