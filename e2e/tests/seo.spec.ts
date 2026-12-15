import { expect, test } from "../fixtures/test";
import { PUBLIC_PAGES } from "../utils/test-data";

test.describe("SEO & page quality", () => {
  for (const { path } of PUBLIC_PAGES) {
    test(`${path}: one h1, meta description, alt text on images`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);

      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect.soft(description, "meta description").toBeTruthy();

      const missingAlt = await page
        .locator("img")
        .evaluateAll((imgs) => imgs.filter((i) => !i.hasAttribute("alt")).map((i) => (i as HTMLImageElement).src));
      expect(missingAlt, "images without alt").toEqual([]);

      await expect(page.locator('link[rel="icon"]').first()).toHaveCount(1);
    });
  }

  test("product page has a product-specific title and no duplicate titles across products", async ({ page }) => {
    await page.goto("/en/boys");
    const hrefs = (
      await page.locator('main article a[href*="/products/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")!))
    )
      .filter((h, i, all) => all.indexOf(h) === i)
      .slice(0, 3);
    const titles = new Set<string>();
    for (const href of hrefs) {
      await page.goto(href);
      titles.add(await page.title());
    }
    expect(titles.size).toBe(hrefs.length);
  });

  test("home page loads within a reasonable time", async ({ page }) => {
    await page.goto("/en", { waitUntil: "load" });
    const timing = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      return { ttfb: nav.responseStart, dcl: nav.domContentLoadedEventEnd, load: nav.loadEventEnd };
    });
    test.info().annotations.push({ type: "timing", description: JSON.stringify(timing) });
    expect.soft(timing.ttfb, "time to first byte (ms)").toBeLessThan(2_000);
    expect(timing.dcl, "DOMContentLoaded (ms)").toBeLessThan(6_000);
  });
});
