import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";

const sourceRoot = new URL("../src/", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/"))
      return { url: new URL(`${specifier.slice(2)}.ts`, sourceRoot).href, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
const { breadcrumbData, productData, storeData } =
  await import("../src/lib/seo/structured-data.ts");

const origin = "https://shop.test";
const variant = (price, stock) => ({ price, stock, images: [] });
const product = (...variants) => ({
  slug: "striped-set",
  name: { en: "Striped Set", ar: "طقم مخطط" },
  description: { en: "", ar: "" },
  category: { name: { en: "Sets", ar: "أطقم" } },
  images: [{ url: "https://img.test/1.jpg", alt: {} }],
  variants,
});

test("one price becomes an Offer in shekels with stock and the page address", () => {
  const data = productData(origin, "ar", product(variant(89, 0), variant(89, 3)));
  assert.equal(data.name, "طقم مخطط");
  assert.equal(data.description, "طقم مخطط");
  assert.deepEqual(data.image, ["https://img.test/1.jpg"]);
  assert.equal(data.offers["@type"], "Offer");
  assert.equal(data.offers.price, 89);
  assert.equal(data.offers.priceCurrency, "ILS");
  assert.equal(data.offers.availability, "https://schema.org/InStock");
  assert.equal(data.offers.url, "https://shop.test/ar/products/striped-set");
});

test("different prices become a range over what can be bought", () => {
  const { offers } = productData(
    origin,
    "en",
    product(variant(40, 0), variant(60, 1), variant(80, 2)),
  );
  assert.equal(offers["@type"], "AggregateOffer");
  assert.deepEqual([offers.lowPrice, offers.highPrice, offers.offerCount], [60, 80, 2]);
});

test("sold-out products say so, and products without a price are left out", () => {
  const soldOut = productData(origin, "en", product(variant(50, 0)));
  assert.equal(soldOut.offers.availability, "https://schema.org/OutOfStock");
  assert.equal(productData(origin, "en", product()), null);
  assert.equal(productData(origin, "en", product(variant(0, 5))), null);
});

test("breadcrumbs number each step and leave the current page without a link", () => {
  const { itemListElement } = breadcrumbData(origin, "en", [
    { name: "Home", path: "" },
    { name: "Boys", path: "/boys" },
    { name: "Striped Set" },
  ]);
  assert.deepEqual(
    itemListElement.map(({ position, item }) => [position, item]),
    [
      [1, "https://shop.test/en"],
      [2, "https://shop.test/en/boys"],
      [3, undefined],
    ],
  );
});

test("store data never publishes unconfirmed contact details", () => {
  const text = JSON.stringify(storeData(origin, "en", "Kids' clothing"));
  assert.doesNotMatch(text, /support@|\+970|"https:\/\/www\.(facebook|tiktok)\.com\/"/);
  assert.match(text, /"@type":"WebSite","name":"Aylol Nest"/);
});

test("every page has its own title and a description that fits in results", async () => {
  for (const locale of ["en", "ar"]) {
    const { Seo } = JSON.parse(
      await readFile(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"),
    );
    const pages = Object.values(Seo).filter((value) => typeof value === "object");
    assert.equal(pages.length, 9);
    assert.equal(new Set(pages.map((page) => page.title)).size, 9);
    assert.equal(new Set(pages.map((page) => page.description)).size, 9);
    for (const { title, description } of pages) {
      assert.ok(title.length <= 47, title);
      assert.ok(description.length <= 155, description);
    }
  }
});
