const VALID_PUBLIC_CATEGORY_IMAGES = new Set([
  "/category/bangles.webp",
  "/category/bangless.webp",
  "/category/bracelet.webp",
  "/category/chain.webp",
  "/category/earrings.webp",
  "/category/menring.webp",
  "/category/men_bracelet.webp",
  "/category/men_chain.webp",
  "/category/men_ring.webp",
  "/category/necklace.webp",
  "/category/ring.webp",
]);

/**
 * Resolves a category's fallback image from the real assets in `/public/category/`.
 */
export function getFallbackCategoryImage(
  name?: string | null,
  gender?: string | null
): string {
  const n = (name || "").toLowerCase();
  const g = (gender || "").toLowerCase();
  const isMen = g === "men" || n.includes("men") || n.includes("kada");

  if (isMen) {
    if (n.includes("bracelet") || n.includes("kada")) return "/category/men_bracelet.webp";
    if (n.includes("chain") || n.includes("pendant") || n.includes("necklace")) {
      return "/category/men_chain.webp";
    }
    return "/category/men_ring.webp";
  }

  if (n.includes("earring")) return "/category/earrings.webp";
  if (n.includes("bangle")) return "/category/bangles.webp";
  if (n.includes("bracelet")) return "/category/bracelet.webp";
  if (n.includes("neck chain") || n === "chains" || n.includes("chain")) {
    return "/category/chain.webp";
  }
  if (
    n.includes("necklace") ||
    n.includes("pendant") ||
    n.includes("bridal") ||
    n.includes("wedding")
  ) {
    return "/category/necklace.webp";
  }
  return "/category/ring.webp";
}

/**
 * Ensures category images always resolve to valid assets.
 * Preserves remote CDN URLs (`/uploads`, `http(s)://`) and verified `/category/*.webp` files,
 * while remapping missing or legacy `/images/...` paths to `/public/category/`.
 */
export function resolveCategoryImage(
  name?: string | null,
  rawImage?: string | null,
  gender?: string | null
): string {
  const trimmed = typeof rawImage === "string" ? rawImage.trim() : "";

  if (trimmed) {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/uploads/")) {
      return trimmed;
    }
    if (VALID_PUBLIC_CATEGORY_IMAGES.has(trimmed)) {
      return trimmed;
    }
  }

  return getFallbackCategoryImage(name, gender);
}
