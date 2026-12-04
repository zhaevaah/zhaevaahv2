import { Request, Response } from "express";
import prisma from "../config/prisma";

export const DEFAULT_TESTIMONIALS = [
  {
    name: "Pooja Hegde",
    role: "Patron • Mumbai",
    headline: "100% Certified Fire & Fit",
    quote:
      "Adding this diamond solitaire ring to my collection didn’t just elevate my style — it changed how confident I feel walking into every room. The brilliance under warm lights is captivating.",
    rating: 5,
    avatar: "/images/avatar_augusta.jpg",
    mediaType: "video",
    mediaImage: "/images/auth_model_1.jpg",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    order: 1,
    isActive: true,
  },
  {
    name: "Ananya Sharma",
    role: "Bridal Patron • New Delhi",
    headline: "Bespoke Bridal Perfection",
    quote:
      "Ordered the Nizam Jadau necklace set for my wedding reception. The concierge team assisted with custom neckline fitting and insured express dispatch within 48 hours.",
    rating: 5,
    avatar: "/images/avatar_donald.jpg",
    mediaType: "video",
    mediaImage:
      "https://ik.imagekit.io/itsgcsspk/zhaevaah/banners/IMG_5854_1795906544899_wo2nz_JCeg_zaLQ.webp",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    order: 2,
    isActive: true,
  },
  {
    name: "Vikramaditya Singhania",
    role: "Patron • Bengaluru",
    headline: "Zero Hidden Gold Charges",
    quote:
      "Authentic BIS hallmarking with IGI certification card included. Exceptional value, total transparency on gold weight, and craftsmanship that rivals the world’s top jewelers.",
    rating: 5,
    avatar: "/images/avatar_john.jpg",
    mediaType: "video",
    mediaImage: "/images/bracelet_hotsell_banner.jpg",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    order: 3,
    isActive: true,
  },
  {
    name: "Meera Nambiar",
    role: "Patron • Chennai",
    headline: "Exquisite 18KT Rose Gold Finish",
    quote:
      "The mirror-polish finish and prong security on the diamond eternity band exceeded all expectations. Delivered in a luxurious tamper-evident velvet presentation box.",
    rating: 5,
    avatar: "/images/avatar_augusta.jpg",
    mediaType: "video",
    mediaImage:
      "https://ik.imagekit.io/itsgcsspk/zhaevaah/banners/IMG_5874_1795908720465_7zy9m_Qc9gYiY2H.webp",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    order: 4,
    isActive: true,
  },
  {
    name: "Devendra & Sunita Roy",
    role: "Patron • Kolkata",
    headline: "Heirloom Quality for Generations",
    quote:
      "Our family has collected fine jewels for decades. Zhaevaah's solitaire signet and craftsmanship are truly timeless. It has become my everyday signature piece.",
    rating: 5,
    avatar: "/images/avatar_donald.jpg",
    mediaType: "video",
    mediaImage:
      "https://ik.imagekit.io/itsgcsspk/zhaevaah/categories/Gemini_Generated_Image_6u7t6t6u7t6t6u7t_1796003454789_jr1um_hmqUqL9Hf.webp",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
    order: 5,
    isActive: true,
  },
];

// Helper to seed if database has zero testimonials
const autoSeedIfEmpty = async () => {
  try {
    const count = await prisma.testimonial.count();
    if (count === 0) {
      for (const story of DEFAULT_TESTIMONIALS) {
        await prisma.testimonial.create({
          data: story,
        });
      }
    }
  } catch (err: any) {
    console.warn("[Testimonial Auto-Seed Note]:", err.message);
  }
};

/**
 * GET /api/testimonials
 * Public endpoint to fetch active customer testimonials
 */
export const getTestimonials = async (req: Request, res: Response): Promise<void> => {
  try {
    let testimonials = await prisma.testimonial.findMany({
      where: { isActive: true },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });

    if (testimonials.length === 0) {
      await autoSeedIfEmpty();
      testimonials = await prisma.testimonial.findMany({
        where: { isActive: true },
        orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      });
    }

    res.status(200).json({
      success: true,
      testimonials: testimonials.length > 0 ? testimonials : DEFAULT_TESTIMONIALS,
    });
  } catch (error: any) {
    console.warn("[Get Testimonials Warning, fallback to defaults]:", error.message);
    res.status(200).json({
      success: true,
      testimonials: DEFAULT_TESTIMONIALS,
      isFallback: true,
    });
  }
};

/**
 * GET /api/testimonials/admin
 * Admin endpoint to list all testimonials (active & inactive)
 */
export const getAllTestimonialsAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    let testimonials = await prisma.testimonial.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });

    if (testimonials.length === 0) {
      await autoSeedIfEmpty();
      testimonials = await prisma.testimonial.findMany({
        orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      });
    }

    res.status(200).json({
      success: true,
      testimonials,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch testimonials for admin",
    });
  }
};

/**
 * POST /api/testimonials
 * Admin endpoint to create a new customer testimonial
 */
export const createTestimonial = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      name,
      role,
      avatar,
      headline,
      quote,
      rating,
      mediaType,
      mediaImage,
      videoUrl,
      isActive,
      order,
    } = req.body;

    if (!name || !quote || !mediaImage) {
      res.status(400).json({
        success: false,
        message: "Patron Name, Review Quote, and Media Image are required.",
      });
      return;
    }

    const created = await prisma.testimonial.create({
      data: {
        name: String(name).trim(),
        role: role ? String(role).trim() : "Patron",
        avatar: avatar ? String(avatar).trim() : "/images/avatar_augusta.jpg",
        headline: headline ? String(headline).trim() : "",
        quote: String(quote).trim(),
        rating: rating !== undefined ? Number(rating) : 5,
        mediaType: mediaType === "video" ? "video" : "image",
        mediaImage: String(mediaImage).trim(),
        videoUrl: videoUrl ? String(videoUrl).trim() : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        order: order !== undefined ? Number(order) : 0,
      },
    });

    res.status(201).json({
      success: true,
      message: "Testimonial created successfully",
      testimonial: created,
    });
  } catch (error: any) {
    console.error("[Create Testimonial Error]:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create testimonial",
    });
  }
};

/**
 * PUT /api/testimonials/:id
 * Admin endpoint to update an existing testimonial
 */
export const updateTestimonial = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      name,
      role,
      avatar,
      headline,
      quote,
      rating,
      mediaType,
      mediaImage,
      videoUrl,
      isActive,
      order,
    } = req.body;

    const data: any = {};
    if (name !== undefined) data.name = String(name).trim();
    if (role !== undefined) data.role = String(role).trim();
    if (avatar !== undefined) data.avatar = String(avatar).trim();
    if (headline !== undefined) data.headline = String(headline).trim();
    if (quote !== undefined) data.quote = String(quote).trim();
    if (rating !== undefined) data.rating = Number(rating);
    if (mediaType !== undefined) data.mediaType = mediaType === "video" ? "video" : "image";
    if (mediaImage !== undefined) data.mediaImage = String(mediaImage).trim();
    if (videoUrl !== undefined) data.videoUrl = videoUrl ? String(videoUrl).trim() : null;
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (order !== undefined) data.order = Number(order);

    const updated = await prisma.testimonial.update({
      where: { id },
      data,
    });

    res.status(200).json({
      success: true,
      message: "Testimonial updated successfully",
      testimonial: updated,
    });
  } catch (error: any) {
    console.error("[Update Testimonial Error]:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update testimonial",
    });
  }
};

/**
 * DELETE /api/testimonials/:id
 * Admin endpoint to delete a testimonial
 */
export const deleteTestimonial = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await prisma.testimonial.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: "Testimonial deleted successfully",
    });
  } catch (error: any) {
    console.error("[Delete Testimonial Error]:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete testimonial",
    });
  }
};

/**
 * POST /api/testimonials/seed
 * Admin endpoint to re-seed or reset default luxury customer stories
 */
export const seedDefaultTestimonials = async (req: Request, res: Response): Promise<void> => {
  try {
    for (const story of DEFAULT_TESTIMONIALS) {
      await prisma.testimonial.create({
        data: story,
      });
    }

    const all = await prisma.testimonial.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });

    res.status(200).json({
      success: true,
      message: "Default luxury testimonials populated successfully",
      testimonials: all,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to seed default testimonials",
    });
  }
};
