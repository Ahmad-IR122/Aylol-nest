import { contactConfig } from "@/lib/contact/config";
import { galleryImages } from "@/lib/products/selection";
import type { StorefrontProduct } from "@/types/storefront";

type Language = "ar" | "en";
type Data = Record<string, unknown>;

const brand = { ar: "أيلول نيست", en: "Aylol Nest" };

/** Who runs the shop and what the site is called. Belongs on the home page. */
export function storeData(origin: string, language: Language, description: string): Data {
  const other = language === "ar" ? "en" : "ar";
  const store = `${origin}/#store`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": store,
        name: brand[language],
        alternateName: brand[other],
        url: `${origin}/`,
        logo: `${origin}/images/aylol-nest-logo.png`,
        description,
        // Only contact details confirmed in the settings are published.
        email: contactConfig.email ?? undefined,
        telephone: contactConfig.phone ?? undefined,
        sameAs: [
          contactConfig.instagram ?? "https://www.instagram.com/aylol.nest",
          contactConfig.facebook,
          contactConfig.tiktok,
        ].filter(Boolean),
      },
      {
        "@type": "WebSite",
        name: brand[language],
        alternateName: [brand[other], new URL(origin).hostname],
        url: `${origin}/`,
        inLanguage: ["ar", "en"],
        publisher: { "@id": store },
      },
    ],
  };
}

/** Price and stock of a product, or null when nothing can be bought. */
export function productData(
  origin: string,
  language: Language,
  product: StorefrontProduct,
): Data | null {
  const inStock = product.variants.filter(({ stock }) => stock > 0);
  const prices = (inStock.length ? inStock : product.variants)
    .map(({ price }) => price)
    .filter((price) => price > 0);
  if (!prices.length) return null;

  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const shared = {
    priceCurrency: "ILS",
    availability: `https://schema.org/${inStock.length ? "InStock" : "OutOfStock"}`,
    url: `${origin}/${language}/products/${product.slug}`,
    seller: { "@type": "OnlineStore", "@id": `${origin}/#store`, name: brand[language] },
  };
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name[language],
    description: product.description[language] || product.name[language],
    image: galleryImages(product.images, product.variants).map(({ url }) => url),
    category: product.category?.name[language],
    offers:
      low === high
        ? { "@type": "Offer", price: low, ...shared }
        : {
            "@type": "AggregateOffer",
            lowPrice: low,
            highPrice: high,
            offerCount: prices.length,
            ...shared,
          },
  };
}

/** The breadcrumb shown on a product page. */
export function breadcrumbData(
  origin: string,
  language: Language,
  trail: { name: string; path?: string }[],
): Data {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      // Search engines use the page's own address for the last step.
      item: path === undefined ? undefined : `${origin}/${language}${path}`,
    })),
  };
}
