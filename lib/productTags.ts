export const CURATED_PRODUCT_TAGS: readonly string[] = [
  "Couple",
  "Party",
  "Gift For Her",
  "Gift For Him",
  "Professional",
  "Daily Wear",
  "Wedding & Bridal",
  "Engagement",
  "Anniversary",
  "Festive",
  "Minimalist",
  "Statement",
];

type TagReadableProduct = {
  tags?: string[] | null;
  gender?: string | null;
  category?: string | null;
  title?: string | null;
  description?: string | null;
  gemstone?: string | null;
};

/**
 * Returns explicit database tags when present, or infers sensible occasion/gift/style tags
 * from product attributes so filtering and search work across the entire catalog out of the box.
 */
export function getProductTags(product?: TagReadableProduct | null): string[] {
  if (!product) return [];

  if (Array.isArray(product.tags) && product.tags.length > 0) {
    return Array.from(
      new Set(product.tags.map((t) => String(t).trim()).filter(Boolean))
    );
  }

  const inferred = new Set<string>();
  const gender = (product.gender || "").toLowerCase();
  const cat = (product.category || "").toLowerCase();
  const title = (product.title || "").toLowerCase();
  const desc = (product.description || "").toLowerCase();
  const combined = `${cat} ${title} ${desc} ${(product.gemstone || "").toLowerCase()}`;

  if (gender === "men") {
    inferred.add("Gift For Him");
  } else if (gender === "women") {
    inferred.add("Gift For Her");
  } else if (gender === "unisex") {
    inferred.add("Gift For Her");
    inferred.add("Gift For Him");
    inferred.add("Couple");
  }

  if (cat.includes("men")) inferred.add("Gift For Him");
  if (cat.includes("women") || cat.includes("bangle") || cat.includes("earring")) {
    inferred.add("Gift For Her");
  }

  if (combined.includes("solitaire") || combined.includes("engagement") || combined.includes("eternity")) {
    inferred.add("Engagement");
    inferred.add("Couple");
    inferred.add("Anniversary");
  }
  if (combined.includes("couple") || combined.includes("band") || combined.includes("pair")) {
    inferred.add("Couple");
    inferred.add("Anniversary");
  }
  if (combined.includes("bridal") || combined.includes("wedding") || combined.includes("necklace set") || combined.includes("bangle")) {
    inferred.add("Wedding & Bridal");
    inferred.add("Festive");
    inferred.add("Statement");
  }
  if (combined.includes("party") || combined.includes("cocktail") || combined.includes("evening") || combined.includes("cluster") || combined.includes("halo") || combined.includes("diamond")) {
    inferred.add("Party");
  }
  if (
    combined.includes("executive") ||
    combined.includes("signet") ||
    combined.includes("cufflink") ||
    combined.includes("chain") ||
    combined.includes("pendant") ||
    combined.includes("stud") ||
    combined.includes("office") ||
    combined.includes("professional")
  ) {
    inferred.add("Professional");
    inferred.add("Minimalist");
  }
  if (
    combined.includes("daily") ||
    combined.includes("casual") ||
    combined.includes("bracelet") ||
    combined.includes("ring") ||
    combined.includes("earring")
  ) {
    inferred.add("Daily Wear");
  }
  if (combined.includes("festive") || combined.includes("diwali") || combined.includes("lotus") || combined.includes("royal")) {
    inferred.add("Festive");
    inferred.add("Statement");
  }

  for (const tag of CURATED_PRODUCT_TAGS) {
    if (combined.includes(tag.toLowerCase())) {
      inferred.add(tag);
    }
  }

  if (inferred.size === 0) {
    inferred.add("Party");
    inferred.add("Daily Wear");
  }

  return Array.from(inferred);
}

export function matchesProductTag(
  product: TagReadableProduct | null | undefined,
  selectedTag: string
): boolean {
  if (!selectedTag || selectedTag === "All Tags") return true;
  const target = selectedTag.trim().toLowerCase();
  return getProductTags(product).some((t) => t.toLowerCase() === target);
}

export function getAvailableFilterTags(
  products: TagReadableProduct[],
  genderScope?: "women" | "men" | "all"
): string[] {
  const ordered = new Set<string>(
    CURATED_PRODUCT_TAGS.filter((tag) => {
      if (genderScope === "women" && tag === "Gift For Him") return false;
      if (genderScope === "men" && tag === "Gift For Her") return false;
      return true;
    })
  );

  for (const prod of products) {
    for (const tag of getProductTags(prod)) {
      ordered.add(tag);
    }
  }

  return ["All Tags", ...Array.from(ordered)];
}
