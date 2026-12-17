import type { Category } from "@/types/category";

export type CategoryOption = { category: Category; label: string };

/**
 * Builds select options whose labels include the parent name
 * ("Girls Clothing / Sets"), so sub-categories that share a name stay
 * distinguishable. Options are sorted by label so siblings group together.
 */
export function categoryOptions(categories: Category[], language: "ar" | "en"): CategoryOption[] {
  const byId = new Map(categories.map((category) => [category._id, category]));
  const collator = new Intl.Collator(language);

  return categories
    .map((category) => {
      const parent = category.parent ? byId.get(category.parent) : undefined;
      const name = category.name[language];
      return { category, label: parent ? `${parent.name[language]} / ${name}` : name };
    })
    .sort((a, b) => collator.compare(a.label, b.label));
}
