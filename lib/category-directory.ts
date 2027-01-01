export type CategorySortOption = "name-asc" | "name-desc" | "most-guides";

export type CategoryTone = "sage" | "sand" | "lavender" | "rose" | "blue";

export type CategoryIconKey =
  | "arthritis"
  | "bone-health"
  | "cognitive-health"
  | "heart-health"
  | "immune-health"
  | "joint-pain"
  | "metabolic-health"
  | "sleep-relaxation"
  | "sports-performance"
  | "stress-cortisol"
  | "default";

export interface RawCategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  metaDescription?: string | null;
  isHub: boolean;
  iconKey?: string | null;
  guideCount: number | null;
}

export interface CategoryDirectoryItem {
  id: string;
  name: string;
  slug: string;
  href: string;
  description: string | null;
  hasGeneratedFillerDescription: boolean;
  guideCount: number | null;
  iconKey: CategoryIconKey;
  tone: CategoryTone;
}

const SLUG_VISUAL_MAP: Record<
  string,
  { iconKey: CategoryIconKey; tone: CategoryTone }
> = {
  arthritis: { iconKey: "arthritis", tone: "sage" },
  "bone-health": { iconKey: "bone-health", tone: "sand" },
  "cognitive-health": { iconKey: "cognitive-health", tone: "lavender" },
  "heart-health": { iconKey: "heart-health", tone: "rose" },
  "immune-health": { iconKey: "immune-health", tone: "sage" },
  "joint-pain": { iconKey: "joint-pain", tone: "sand" },
  "metabolic-health": { iconKey: "metabolic-health", tone: "blue" },
  "sleep-relaxation": { iconKey: "sleep-relaxation", tone: "lavender" },
  "sports-performance": { iconKey: "sports-performance", tone: "rose" },
  "stress-cortisol": { iconKey: "stress-cortisol", tone: "blue" },
};

const APPROVED_ICON_KEYS = new Set<CategoryIconKey>([
  "arthritis",
  "bone-health",
  "cognitive-health",
  "heart-health",
  "immune-health",
  "joint-pain",
  "metabolic-health",
  "sleep-relaxation",
  "sports-performance",
  "stress-cortisol",
  "default",
]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripHtmlToPlainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Detects the known seed-generated template copy from prisma/seed-ingredients.ts:
 * "Evidence-based clinical research and reviews for <Category Name>."
 */
export function isGeneratedCategoryFiller(
  description: string | null | undefined,
  categoryName: string,
): boolean {
  if (!description) return false;
  const cleaned = stripHtmlToPlainText(description);
  if (!cleaned) return false;
  const escapedName = escapeRegExp(categoryName.trim());
  const seedPattern = new RegExp(
    `^evidence-based clinical research and reviews for\\s+${escapedName}\\.?$`,
    "i",
  );
  return seedPattern.test(cleaned);
}

/**
 * Normalizes a category description for directory display:
 * - Preserves authentic CMS editorial copy in full.
 * - Omits known seed-generated filler sentences.
 * - If a CMS description accidentally holds an entire article (> 360 chars or multiple paragraphs),
 *   falls back to an existing plain-text metaDescription excerpt when available without mid-sentence clipping.
 */
export function resolveCategoryDescription(
  description: string | null | undefined,
  categoryName: string,
  metaDescription?: string | null,
): { text: string | null; isGeneratedFiller: boolean } {
  if (!description || !description.trim()) {
    return { text: null, isGeneratedFiller: false };
  }

  if (isGeneratedCategoryFiller(description, categoryName)) {
    return { text: null, isGeneratedFiller: true };
  }

  const plain = stripHtmlToPlainText(description);
  if (!plain) {
    return { text: null, isGeneratedFiller: false };
  }

  const looksLikeFullArticle =
    plain.length > 360 || /<(p|h[1-6]|ul|ol|table|div)\b/i.test(description);
  if (looksLikeFullArticle && metaDescription && metaDescription.trim()) {
    const plainMeta = stripHtmlToPlainText(metaDescription);
    if (plainMeta && !isGeneratedCategoryFiller(plainMeta, categoryName)) {
      return { text: plainMeta, isGeneratedFiller: false };
    }
  }

  return { text: plain, isGeneratedFiller: false };
}

export function resolveCategoryVisual(
  slug: string,
  approvedIconId?: string | null,
): { iconKey: CategoryIconKey; tone: CategoryTone } {
  const normalizedSlug = slug.trim().toLowerCase();
  const mapped = SLUG_VISUAL_MAP[normalizedSlug];

  if (approvedIconId) {
    const candidate = approvedIconId.trim().toLowerCase() as CategoryIconKey;
    if (APPROVED_ICON_KEYS.has(candidate)) {
      return {
        iconKey: candidate,
        tone: mapped?.tone ?? SLUG_VISUAL_MAP[candidate]?.tone ?? "sage",
      };
    }
  }

  return mapped ?? { iconKey: "default", tone: "sage" };
}

export function toCategoryDirectoryItem(
  raw: RawCategoryRecord,
): CategoryDirectoryItem {
  const { text, isGeneratedFiller } = resolveCategoryDescription(
    raw.description,
    raw.name,
    raw.metaDescription,
  );
  const { iconKey, tone } = resolveCategoryVisual(raw.slug, raw.iconKey);

  return {
    id: raw.id,
    name: raw.name,
    slug: raw.slug,
    href: raw.isHub ? `/${raw.slug}` : `/category/${raw.slug}`,
    description: text,
    hasGeneratedFillerDescription: isGeneratedFiller,
    guideCount:
      typeof raw.guideCount === "number" && Number.isFinite(raw.guideCount)
        ? raw.guideCount
        : null,
    iconKey,
    tone,
  };
}

/**
 * Normalizes text for case-insensitive, whitespace-tolerant topic search
 * that treats "&" and "and" consistently.
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function filterAndSortCategories(
  categories: CategoryDirectoryItem[],
  query: string,
  sort: CategorySortOption,
): CategoryDirectoryItem[] {
  const normalizedQuery = normalizeSearchText(query);

  const filtered = normalizedQuery
    ? categories.filter((category) => {
        const haystack = normalizeSearchText(
          `${category.name} ${category.description ?? ""}`,
        );
        if (haystack.includes(normalizedQuery)) return true;

        // Also support multi-term matching across name + description
        const tokens = normalizedQuery.split(" ").filter(Boolean);
        return tokens.length > 1 && tokens.every((t) => haystack.includes(t));
      })
    : [...categories];

  const sorted = [...filtered];
  if (sort === "name-asc") {
    sorted.sort((a, b) =>
      a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
    );
  } else if (sort === "name-desc") {
    sorted.sort((a, b) =>
      b.name.localeCompare(a.name, "en", { sensitivity: "base" }),
    );
  } else if (sort === "most-guides") {
    sorted.sort((a, b) => {
      const countA = a.guideCount ?? -1;
      const countB = b.guideCount ?? -1;
      if (countB !== countA) return countB - countA;
      return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
    });
  }

  return sorted;
}

const enPluralRules = new Intl.PluralRules("en-US");

export function formatGuideCount(count: number): string {
  const rule = enPluralRules.select(count);
  const formatted = new Intl.NumberFormat("en-US").format(count);
  return rule === "one" ? `${formatted} guide` : `${formatted} guides`;
}

export function formatTopicCount(
  visibleCount: number,
  totalCount: number,
  isFiltered: boolean,
): string {
  const formatNoun = (n: number) =>
    enPluralRules.select(n) === "one" ? "topic" : "topics";
  if (isFiltered) {
    return `Showing ${visibleCount} of ${totalCount} ${formatNoun(totalCount)}`;
  }
  return `${totalCount} ${formatNoun(totalCount)}`;
}
