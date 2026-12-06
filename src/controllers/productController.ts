import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { AuthRequest } from "../middleware/auth";

const hasTagsFieldInClient = Boolean((Prisma as any)?.ProductScalarFieldEnum?.tags);

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit as string, 10) || 20); // 20 per page as requested!
    const skip = (page - 1) * limit;

    const {
      category,
      gender,
      minPrice,
      maxPrice,
      rating,
      metal,
      gemstone,
      tag,
      sort,
      q,
      isFeatured,
      isBestSeller,
    } = req.query;

    const where: any = {
      isAvailable: true,
    };

    const andConditions: any[] = [];

    if (gender && gender !== "all" && gender !== "All") {
      const g = String(gender).toLowerCase();
      andConditions.push({
        OR: [
          { gender: { equals: g, mode: "insensitive" } },
          { gender: { equals: "unisex", mode: "insensitive" } },
        ],
      });
    }

    if (category && category !== "all" && category !== "All") {
      where.category = {
        equals: String(category),
        mode: "insensitive",
      };
    }

    if (metal) {
      where.metal = {
        contains: String(metal),
        mode: "insensitive",
      };
    }

    if (gemstone) {
      where.gemstone = {
        contains: String(gemstone),
        mode: "insensitive",
      };
    }

    if (hasTagsFieldInClient && tag && String(tag).toLowerCase() !== "all" && String(tag).toLowerCase() !== "all tags") {
      const t = String(tag).trim();
      andConditions.push({
        tags: {
          hasSome: Array.from(new Set([t, t.toLowerCase(), t.replace(/\b\w/g, (c) => c.toUpperCase())])),
        },
      });
    }

    if (minPrice || maxPrice) {
      where.priceNum = {};
      if (minPrice) where.priceNum.gte = parseFloat(String(minPrice));
      if (maxPrice) where.priceNum.lte = parseFloat(String(maxPrice));
    }

    if (rating) {
      where.rating = {
        gte: parseFloat(String(rating)),
      };
    }

    if (isFeatured === "true") {
      where.isFeatured = true;
    }

    if (isBestSeller === "true") {
      where.isBestSeller = true;
    }

    if (q) {
      const searchTerm = String(q).trim();
      const titleTag = searchTerm.replace(/\b\w/g, (c) => c.toUpperCase());
      andConditions.push({
        OR: [
          { title: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
          { category: { contains: searchTerm, mode: "insensitive" } },
          { metal: { contains: searchTerm, mode: "insensitive" } },
          { gemstone: { contains: searchTerm, mode: "insensitive" } },
          ...(hasTagsFieldInClient
            ? [{ tags: { hasSome: Array.from(new Set([searchTerm, searchTerm.toLowerCase(), titleTag])) } }]
            : []),
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    // Determine sorting
    let orderBy: any = { createdAt: "desc" };
    if (sort === "price_asc") {
      orderBy = { priceNum: "asc" };
    } else if (sort === "price_desc") {
      orderBy = { priceNum: "desc" };
    } else if (sort === "rating") {
      orderBy = { rating: "desc" };
    } else if (sort === "popular") {
      orderBy = { soldCount: "desc" };
    }

    let products: any[] = [];
    let total = 0;

    try {
      const [dbProducts, dbTotal] = await Promise.all([
        prisma.product.findMany({
          where,
          orderBy,
          skip,
          take: limit,
          include: {
            reviews: {
              select: { rating: true },
            },
          },
        }),
        prisma.product.count({ where }),
      ]);
      products = dbProducts.map((p: any) => {
        const realReviews = Array.isArray(p.reviews) ? p.reviews : [];
        const realCount = realReviews.length;
        const avgRating =
          realCount > 0
            ? Number(
                (
                  realReviews.reduce((acc: number, r: any) => acc + (Number(r.rating) || 0), 0) /
                  realCount
                ).toFixed(1)
              )
            : 0;
        const { reviews: _reviews, ...rest } = p;
        return {
          ...rest,
          reviewsCount: realCount,
          rating: avgRating,
        };
      });
      total = dbTotal;
    } catch (dbErr: any) {
      console.warn("[Database Products Query Warning]:", dbErr.message);
      // Try unconstrained query or fallback
      try {
        products = await prisma.product.findMany({ take: limit });
        total = products.length;
      } catch {
        products = [];
        total = 0;
      }
    }

    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error: any) {
    console.error("[Get Products Error]:", error);
    res.status(200).json({
      success: true,
      products: [],
      pagination: { total: 0, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      message: error.message || "Failed to fetch products",
      isFallback: true,
    });
  }
};

export const getProductByIdOrSlug = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idOrSlug } = req.params;

    // Try finding by slug first, then by id
    let product = await prisma.product.findUnique({
      where: { slug: idOrSlug },
      include: {
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 50,
        },
      },
    });

    if (!product) {
      try {
        product = await prisma.product.findUnique({
          where: { id: idOrSlug },
          include: {
            reviews: {
              orderBy: { createdAt: "desc" },
              take: 50,
            },
          },
        });
      } catch (e) {
        // Not a valid ObjectId
      }
    }

    if (!product) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }

    const realReviews = Array.isArray((product as any).reviews) ? (product as any).reviews : [];
    const realReviewsCount = realReviews.length;
    const realRating =
      realReviewsCount > 0
        ? Number(
            (
              realReviews.reduce((acc: number, r: any) => acc + (Number(r.rating) || 0), 0) /
              realReviewsCount
            ).toFixed(1)
          )
        : 0;

    res.status(200).json({
      success: true,
      product: {
        ...product,
        reviews: realReviews,
        reviewsCount: realReviewsCount,
        rating: realRating,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getRelatedProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idOrSlug } = req.params;

    // Find current product category
    const currentProduct = await prisma.product.findFirst({
      where: {
        OR: [{ slug: idOrSlug }, { id: idOrSlug }],
      },
      select: { id: true, category: true },
    });

    const category = currentProduct ? currentProduct.category : undefined;
    const excludeId = currentProduct ? currentProduct.id : idOrSlug;

    const related = await prisma.product.findMany({
      where: {
        id: { not: excludeId },
        ...(category ? { category } : {}),
        isAvailable: true,
      },
      take: 4,
      orderBy: { rating: "desc" },
    });

    res.status(200).json({ success: true, related });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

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

function resolveCategoryImagePath(name?: string | null, rawImage?: string | null, gender?: string | null): string {
  const trimmed = typeof rawImage === "string" ? rawImage.trim() : "";
  if (trimmed) {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/uploads/")) {
      return trimmed;
    }
    if (VALID_PUBLIC_CATEGORY_IMAGES.has(trimmed)) {
      return trimmed;
    }
  }
  const n = (name || "").toLowerCase();
  const g = (gender || "").toLowerCase();
  if (g === "men" || n.includes("men") || n.includes("kada")) {
    if (n.includes("bracelet") || n.includes("kada")) return "/category/men_bracelet.webp";
    if (n.includes("chain") || n.includes("pendant") || n.includes("necklace")) return "/category/men_chain.webp";
    return "/category/men_ring.webp";
  }
  if (n.includes("earring")) return "/category/earrings.webp";
  if (n.includes("bangle")) return "/category/bangles.webp";
  if (n.includes("bracelet")) return "/category/bracelet.webp";
  if (n.includes("neck chain") || n === "chains" || n.includes("chain")) return "/category/chain.webp";
  if (n.includes("necklace") || n.includes("pendant") || n.includes("bridal") || n.includes("wedding")) {
    return "/category/necklace.webp";
  }
  return "/category/ring.webp";
}

export const getCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const { gender } = req.query;
    const catWhere: any = {};

    if (gender && gender !== "all" && gender !== "All") {
      const g = String(gender).toLowerCase();
      catWhere.OR = [
        { gender: { equals: g, mode: "insensitive" } },
        { gender: { equals: "all", mode: "insensitive" } },
        { gender: null },
      ];
    }

    // 1. Fetch categories from Category table
    const dbCategories = await prisma.category.findMany({
      where: catWhere,
      orderBy: { order: "asc" },
    });

    // 2. Compute product counts for each category
    const products = await prisma.product.findMany({
      select: { category: true, gender: true },
    });

    const countMap: { [key: string]: number } = {};
    products.forEach((p: any) => {
      const nameKey = p.category?.toLowerCase().trim();
      if (nameKey) {
        countMap[nameKey] = (countMap[nameKey] || 0) + 1;
      }
    });

    const categories = dbCategories.map((c: any) => {
      const count =
        countMap[c.name.toLowerCase().trim()] ||
        countMap[c.slug.toLowerCase().trim()] ||
        0;

      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description || null,
        image: resolveCategoryImagePath(c.name, c.image, c.gender),
        badge: c.badge || null,
        gender: c.gender || "all",
        showInMenu: c.showInMenu,
        order: c.order,
        count,
        itemCount: `${count || 3} ${count === 1 ? "Design" : "Designs"}`,
      };
    });

    res.status(200).json({ success: true, categories });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMensProducts = async (req: Request, res: Response): Promise<void> => {
  req.query.gender = "men";
  return getProducts(req, res);
};

export const getWomensProducts = async (req: Request, res: Response): Promise<void> => {
  req.query.gender = "women";
  return getProducts(req, res);
};

export const getProductReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idOrSlug } = req.params;
    const target = await prisma.product.findFirst({
      where: {
        OR: [{ slug: idOrSlug }, { id: idOrSlug }],
      },
      select: { id: true },
    }).catch(() => null);

    if (!target) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }

    const reviews = await prisma.review.findMany({
      where: { productId: target.id },
      orderBy: { createdAt: "desc" },
    });

    const reviewsCount = reviews.length;
    const rating =
      reviewsCount > 0
        ? Number(
            (
              reviews.reduce((sum: number, r: any) => sum + (Number(r.rating) || 0), 0) /
              reviewsCount
            ).toFixed(1)
          )
        : 0;

    res.status(200).json({
      success: true,
      reviews,
      reviewsCount,
      rating,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createProductReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Please log in to write a review." });
      return;
    }

    const { idOrSlug } = req.params;
    const { userName, rating, comment } = req.body || {};

    const resolvedUserName = req.user.name?.trim() || (userName ? String(userName).trim() : "");
    if (!resolvedUserName) {
      res.status(400).json({ success: false, message: "Name is required." });
      return;
    }
    if (!comment || !String(comment).trim()) {
      res.status(400).json({ success: false, message: "Review comment is required." });
      return;
    }

    const parsedRating = Math.min(5, Math.max(1, Number(rating) || 5));

    const target = await prisma.product.findFirst({
      where: {
        OR: [{ slug: idOrSlug }, { id: idOrSlug }],
      },
      select: { id: true },
    }).catch(() => null);

    if (!target) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }

    const review = await prisma.review.create({
      data: {
        productId: target.id,
        userId: req.user.id,
        userName: resolvedUserName,
        userAvatar: req.user.avatar || null,
        rating: parsedRating,
        comment: String(comment).trim(),
        verifiedPurchase: false,
      },
    });

    const reviews = await prisma.review.findMany({
      where: { productId: target.id },
      orderBy: { createdAt: "desc" },
    });

    const reviewsCount = reviews.length;
    const avgRating =
      reviewsCount > 0
        ? Number(
            (
              reviews.reduce((sum: number, r: any) => sum + (Number(r.rating) || 0), 0) /
              reviewsCount
            ).toFixed(1)
          )
        : 0;

    await prisma.product.update({
      where: { id: target.id },
      data: {
        reviewsCount,
        rating: avgRating,
      },
    });

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      review,
      reviews,
      reviewsCount,
      rating: avgRating,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

