import { expect, test } from "../fixtures/test";
import { PRODUCT, PUBLIC_PAGES } from "../utils/test-data";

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

  for (const [from, to] of [
    ["/en/explor", "/en/explore"],
    ["/ar/newArrivals?page=2", "/ar/new-arrivals?page=2"],
  ]) {
    test(`${from} permanently redirects to ${to}`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(response.headers().location).toMatch(new RegExp(`${to.replace("?", "\\?")}$`));
    });
  }

  test("each listing page has its own title and canonical", async ({ page }) => {
    await page.goto("/en/boys?page=2");
    await expect(page).toHaveTitle("Boys' Clothes, Cash on Delivery – Page 2 | Aylol Nest");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/boys\?page=2$/);
  });

  for (const locale of ["en", "ar"]) {
    test(`${locale}: public pages have their own description, canonical and share preview`, async ({ page, request }) => {
      const descriptions = new Set<string>();
      const images = new Set<string>();
      const paths = PUBLIC_PAGES.map(({ path }) => path.replace(/^\/en/, `/${locale}`)).filter(
        (path) => !path.endsWith("/cart"),
      );
      for (const path of paths) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        const content = (selector: string) => page.locator(selector).first().getAttribute("content");
        descriptions.add((await content('meta[name="description"]'))!);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
        expect(await content('meta[property="og:title"]')).toBeTruthy();
        expect(await content('meta[name="twitter:card"]')).toBe("summary_large_image");
        images.add((await content('meta[property="og:image"]'))!);
      }
      expect(descriptions.size).toBe(paths.length);
      // The shared default picture plus the product's own photo.
      expect(images.size).toBe(2);
      const share = [...images].find((url) => url.endsWith("/images/share.jpg"))!;
      const response = await request.get(new URL(share).pathname);
      expect(response.headers()["content-type"]).toBe("image/jpeg");
    });
  }

  test("home and product pages carry structured data that matches the page", async ({ page }) => {
    const read = async () =>
      (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));

    await page.goto("/en");
    const [store] = await read();
    expect(store["@graph"].map((node: { "@type": string }) => node["@type"])).toEqual(["OnlineStore", "WebSite"]);

    await page.goto(`/en/products/${PRODUCT.slug}`);
    const [product, breadcrumb] = await read();
    expect(product).toMatchObject({ "@type": "Product", name: PRODUCT.name, offers: { priceCurrency: "ILS" } });
    const price = product.offers.price ?? product.offers.lowPrice;
    await expect(page.locator("main")).toContainText(new RegExp(`${price}(\\.00)?\\b`));
    expect(breadcrumb.itemListElement.at(-1).name).toBe(PRODUCT.name);
  });

  for (const path of ["/en/cart", "/en/sign-in", "/en/sign-up"]) {
    test(`${path} is kept out of search results`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    });
  }

  test("robots.txt is served directly and points to the sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt", {
      maxRedirects: 0,
      headers: { Accept: "text/html" },
    });
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toMatch(/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/m);
    expect(body).not.toMatch(/^Disallow: \/$/m);
  });

  test("sitemap lists both languages of pages and products", async ({ request }) => {
    const response = await request.get("/sitemap.xml", {
      maxRedirects: 0,
      headers: { Accept: "text/html" },
    });
    expect(response.status()).toBe(200);
    const urls = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
    expect(new Set(urls).size).toBe(urls.length);
    for (const path of ["/en", "/ar", "/en/explore", "/ar/new-arrivals"]) expect(urls).toContain(path);
    expect(urls.some((path) => path.startsWith("/en/products/"))).toBe(true);
    expect(urls.some((path) => /admin|cart|checkout|sign-|orders/.test(path))).toBe(false);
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
