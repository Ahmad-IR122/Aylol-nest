/**
 * Shared test data. Override the product used by the cart / checkout flows with
 * E2E_PRODUCT_SLUG if the demo catalogue changes.
 */
export const PRODUCT = {
  slug: process.env.E2E_PRODUCT_SLUG ?? "demo-newborn-sets-striped",
  name: process.env.E2E_PRODUCT_NAME ?? "Striped Newborn Two-Piece Set",
};

export const LOCALES = ["en", "ar"] as const;

/** Public storefront pages: path, expected <title> start, expected <h1>. */
export const PUBLIC_PAGES = [
  { path: "/en", title: /^Kids' Clothing in Palestine.* \| Aylol Nest/, h1: /Little Outfits/ },
  { path: "/en/explore", title: /^Kids' Clothing Picks and Gift Ideas \| Aylol Nest/, h1: "Explore" },
  { path: "/en/boys", title: /^Boys' Clothes, Cash on Delivery \| Aylol Nest/, h1: "Boys Clothing" },
  { path: "/en/girls", title: /^Girls' Clothes: Dresses, Sets & Tops \| Aylol Nest/, h1: "Girls Clothing" },
  { path: "/en/babies", title: /^Newborn & Baby Clothes \| Aylol Nest/, h1: "Newborn Clothing" },
  { path: "/en/new-arrivals", title: /^New Arrivals in Kids' Clothing \| Aylol Nest/, h1: "New Arrivals" },
  { path: "/en/contact", title: /^Contact Us \| Aylol Nest/, h1: "Contact Us" },
  { path: "/en/faq", title: /^FAQ: Delivery, Sizes and Payment \| Aylol Nest/, h1: "Frequently Asked Questions" },
  { path: "/en/exchange-policy", title: /^Exchange Policy \| Aylol Nest/, h1: "Exchange policy" },
  { path: "/en/cart", title: /^Your bag \| Aylol Nest/, h1: "Your bag" },
  { path: `/en/products/${PRODUCT.slug}`, title: new RegExp(`^${PRODUCT.name} \\| Aylol Nest`), h1: PRODUCT.name },
] as const;

/** Category listings that use the shared product grid + pagination. */
export const CATEGORY_PAGES = [
  { path: "/en/boys", h1: "Boys Clothing" },
  { path: "/en/girls", h1: "Girls Clothing" },
  { path: "/en/babies", h1: "Newborn Clothing" },
  { path: "/en/new-arrivals", h1: "New Arrivals" },
  { path: "/en/explore", h1: "Explore" },
] as const;

export const SHIPPING_REGIONS = [
  { name: "West Bank", fee: 20 },
  { name: "Jerusalem", fee: 30 },
  { name: "48 Areas", fee: 70 },
] as const;

export const CUSTOMER = {
  name: "Playwright Test Customer",
  phone: "+970 59 000 0000",
  city: "Jenin",
  address: "Automated test address - please ignore",
  notes: "E2E automated test order - please ignore",
  email: "e2e-tests@example.com",
};

/** Parses "₪1,234.50" into 1234.5. */
export function parsePrice(text: string): number {
  const match = text.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`No price found in "${text}"`);
  return Number(match[1]);
}

export function formatPrice(value: number): string {
  return `₪${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
