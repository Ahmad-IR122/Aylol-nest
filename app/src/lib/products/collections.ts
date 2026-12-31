/** Storefront collection pages: their URL and the root category they list. */
export const collections = {
  boys: { path: "/boys", categorySlug: "boys-clothing" },
  girls: { path: "/girls", categorySlug: "girls-clothing" },
  babies: { path: "/babies", categorySlug: "newborn-clothing" },
  newArrivals: { path: "/new-arrivals", categorySlug: null },
} as const;

export type Collection = keyof typeof collections;
export type CategoryCollection = Exclude<Collection, "newArrivals">;
export type CollectionCategorySlug = (typeof collections)[CategoryCollection]["categorySlug"];
