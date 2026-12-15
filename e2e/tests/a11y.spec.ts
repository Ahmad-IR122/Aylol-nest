import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "../fixtures/test";
import { PRODUCT } from "../utils/test-data";

/**
 * Automated WCAG 2.1 AA scan with axe-core. Fails on "critical" and "serious"
 * issues; "moderate"/"minor" ones are attached to the report for review.
 */
const pages = [
  "/en",
  "/en/boys",
  `/en/products/${PRODUCT.slug}`,
  "/en/cart",
  "/en/checkout",
  "/en/contact",
  "/en/faq",
  "/en/exchange-policy",
  "/ar",
];

test.describe("Accessibility (axe-core, WCAG 2.1 AA)", () => {
  for (const path of pages) {
    test(`${path} has no critical or serious violations`, async ({ page }, testInfo) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle").catch(() => {});

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        // Third-party widgets we don't control.
        .exclude(".cl-rootBox")
        .analyze();

      await testInfo.attach("axe-results.json", {
        body: JSON.stringify(results.violations, null, 2),
        contentType: "application/json",
      });

      const blocking = results.violations
        .filter((v) => v.impact === "critical" || v.impact === "serious")
        .map((v) => `${v.impact}: ${v.id} — ${v.help} (${v.nodes.length}×) e.g. ${v.nodes[0]?.target.join(" ")}`);
      expect(blocking, blocking.join("\n")).toEqual([]);
    });
  }

  test("keyboard users can reach the main navigation and skip through the header", async ({ page }) => {
    await page.goto("/en");
    const focused: string[] = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      focused.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          return (el?.getAttribute("aria-label") || el?.innerText || el?.tagName || "").trim();
        }),
      );
    }
    expect(focused).toEqual(expect.arrayContaining(["Boys", "Girls", "Toggle theme"]));
  });

  test("focused elements show a visible focus indicator", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("link", { name: "Shop Boys" }).focus();
    const style = await page.getByRole("link", { name: "Shop Boys" }).evaluate((el) => {
      const s = getComputedStyle(el);
      return { outline: s.outlineStyle, width: s.outlineWidth, shadow: s.boxShadow };
    });
    const hasIndicator = (style.outline !== "none" && style.width !== "0px") || style.shadow !== "none";
    expect(hasIndicator, JSON.stringify(style)).toBe(true);
  });
});
