import { Request, Response } from "express";
import prisma from "../config/prisma";

const FALLBACK_BANNERS = [
  {
    id: "hero-1",
    title: "Timeless Symphony Of Gold & Gems",
    type: "HERO",
    image: "https://ik.imagekit.io/itsgcsspk/zhaevaah/banners/IMG_5854_1795906544899_wo2nz_JCeg_zaLQ.webp",
    mobileImage: "https://ik.imagekit.io/itsgcsspk/zhaevaah/banners/IMG_5874_1795906614685_eauly_JyPj4sr-8.webp",
    link: "/shop?category=Wedding%20%26%20Bridal%20Sets",
    position: 1,
    isActive: true,
  },
  {
    id: "hero-2",
    title: "New Luxury Jewellery Banner",
    type: "HERO",
    image: "https://ik.imagekit.io/itsgcsspk/zhaevaah/banners/IMG_5854_1795908706814_struq_pENhue-o_.webp",
    mobileImage: "https://ik.imagekit.io/itsgcsspk/zhaevaah/banners/IMG_5874_1795908720465_7zy9m_Qc9gYiY2H.webp",
    link: "/shop",
    position: 2,
    isActive: true,
  },
  {
    id: "promo-1",
    title: "Save 10% When You Join ZHAEVAAH, Use Promo",
    type: "PROMO_TOP",
    discount: "ZHAEVAAH10",
    badge: "SPECIAL OFFER",
    link: "/shop",
    position: 1,
    isActive: true,
  },
  {
    id: "promo-2",
    title: "Save 20% on Festive Diamond Jewellery, Use Promo",
    type: "PROMO_TOP",
    discount: "DIWALI20",
    badge: "DIWALI SALE",
    link: "/shop?category=Diamond%20Rings",
    position: 2,
    isActive: true,
  },
  {
    id: "category-grid-1",
    title: "Yellow Gold & Diamond Ring",
    subtitle: "DIAMOND RINGS",
    type: "CATEGORY_GRID",
    image: "/images/category_rings.jpg",
    link: "/women?category=Diamond%20Rings",
    ctaText: "SHOP NOW",
    position: 1,
    isActive: true,
  },
  {
    id: "category-grid-2",
    title: "Infinity Diamond Bracelet",
    subtitle: "DIAMOND BRACELETS",
    type: "CATEGORY_GRID",
    image: "/images/category_bracelet.jpg",
    link: "/women?category=Diamond%20Bracelets",
    ctaText: "SHOP NOW",
    position: 2,
    isActive: true,
  },
  {
    id: "category-grid-3",
    title: "Teardrop Diamond Pendant",
    subtitle: "DIAMOND PENDANT",
    type: "CATEGORY_GRID",
    image: "/images/category_pendant.jpg",
    link: "/women?category=Necklaces%20%26%20Pendants",
    ctaText: "SHOP NOW",
    position: 3,
    isActive: true,
  },
  {
    id: "ad-double-1",
    title: "Women's Rose Gold Necklace",
    subtitle: "STYLISH NECKLACE",
    type: "AD_DOUBLE",
    image: "/images/ad_banner_necklace_full.jpg",
    link: "/women?category=Necklaces%20%26%20Pendants",
    ctaText: "SHOP NOW",
    position: 1,
    isActive: true,
  },
  {
    id: "ad-double-2",
    title: "Rose Gold Ring For Women",
    subtitle: "BEST WEDDING RING",
    type: "AD_DOUBLE",
    image: "/images/ad_banner_ring_full.jpg",
    link: "/women?category=Diamond%20Rings",
    ctaText: "SHOP NOW",
    position: 2,
    isActive: true,
  },
  {
    id: "6b0b707caec7ecf0b8c458d9",
    title: "Shine With Grace - Exclusive Top Deals",
    subtitle: "Up to 35% Off on BIS 916 Hallmarked Gold & Natural Diamonds",
    type: "TOP_DEALS",
    image: "https://ik.imagekit.io/itsgcsspk/zhaevaah/banners/top-deals/IMG_5854_1795909677600_g0m3z_PIzV4i-IbXuy.webp",
    mobileImage: "https://ik.imagekit.io/itsgcsspk/zhaevaah/banners/IMG_5874_1795906614685_eauly_JyPj4sr-8.webp",
    link: "/women",
    ctaText: "EXPLORE OFFERS",
    badge: "FESTIVAL EXCLUSIVE",
    discount: "UP TO 35% OFF",
    position: 1,
    isActive: true,
  },
  {
    id: "women-banner-1",
    title: "Drop Cut Blue Necklace With Earrings Set",
    subtitle: "THIS WEEK'S HIGHLIGHTS",
    type: "WOMEN",
    image: "/images/drop_cut_blue_banner.jpg",
    link: "/women?category=diamond-rings",
    ctaText: "SHOP NOW",
    position: 1,
    isActive: true,
  },
  {
    id: "women-banner-2",
    title: "Solitaire Symphony Rings",
    subtitle: "SOLITAIRE ATELIER",
    type: "WOMEN",
    image: "/images/ring_beckons_banner.jpg",
    link: "/women?category=solitaire-rings",
    ctaText: "SHOP NOW",
    position: 2,
    isActive: true,
  },
  {
    id: "women-banner-3",
    title: "Couture Necklaces Atelier",
    subtitle: "DIAMOND PENDANTS",
    type: "WOMEN",
    image: "/images/ad_banner_necklace_full.jpg",
    link: "/women?category=diamond-pendant",
    ctaText: "SHOP NOW",
    position: 3,
    isActive: true,
  },
  {
    id: "men-banner-1",
    title: "Men's Luxury Bracelet & Kada",
    subtitle: "IMPERIAL ATELIER & VAULT",
    type: "MEN",
    image: "/images/bracelet_hotsell_banner.jpg",
    link: "/men?category=mens-bracelets-kadas",
    ctaText: "SHOP NOW",
    position: 1,
    isActive: true,
  },
  {
    id: "men-banner-2",
    title: "Imperial Vault Signet Rings",
    subtitle: "SOVEREIGN SIGNETS",
    type: "MEN",
    image: "/images/ring_beckons_banner.jpg",
    link: "/men?category=mens-rings",
    ctaText: "SHOP NOW",
    position: 2,
    isActive: true,
  },
  {
    id: "men-banner-3",
    title: "Handcrafted 18kt Vault Accents",
    subtitle: "CHAINS & ACCENTS",
    type: "MEN",
    image: "/images/ad_banner_ring_full.jpg",
    link: "/men?category=chains-pendants",
    ctaText: "SHOP NOW",
    position: 3,
    isActive: true,
  },
];

const filterOutDummy = (items: any[]) =>
  items.filter(
    (b) =>
      b &&
      !b.image?.includes("hero_woman") &&
      !b.mobileImage?.includes("hero_woman") &&
      !b.title?.includes("Woman In Golden Rings") &&
      !b.image?.includes("ZhaevaahHero") &&
      !b.image?.includes("collection.webp")
  );

export const getBanners = async (req: Request, res: Response): Promise<void> => {
  try {
    const { type } = req.query;

    const where: any = { isActive: true };
    if (type) {
      const typeUpper = String(type).toUpperCase();
      if (typeUpper === "WOMEN" || typeUpper === "WOMEN_BANNER") {
        where.type = { in: ["WOMEN", "WOMEN_BANNER"] };
      } else if (typeUpper === "MEN" || typeUpper === "MEN_BANNER") {
        where.type = { in: ["MEN", "MEN_BANNER"] };
      } else {
        where.type = typeUpper;
      }
    }

    let banners: any[] = [];
    try {
      banners = await prisma.banner.findMany({
        where,
        orderBy: { position: "asc" },
      });
      banners = filterOutDummy(banners);
    } catch (dbErr: any) {
      console.warn("[Database Banner Query Warning, using fallback]:", dbErr.message);
      banners = filterOutDummy(
        FALLBACK_BANNERS.filter((b: any) => {
          if (type) {
            const t = String(type).toUpperCase();
            if (t === "WOMEN" || t === "WOMEN_BANNER") return b.type === "WOMEN" || b.type === "WOMEN_BANNER";
            if (t === "MEN" || t === "MEN_BANNER") return b.type === "MEN" || b.type === "MEN_BANNER";
            return b.type === t;
          }
          return b.isActive;
        })
      );
    }

    if (!banners || banners.length === 0) {
      const typeUpper = type ? String(type).toUpperCase() : "";
      if (typeUpper === "MARQUEE") {
        banners = [];
      } else {
        banners = filterOutDummy(
          FALLBACK_BANNERS.filter((b: any) => {
            if (type) {
              if (typeUpper === "WOMEN" || typeUpper === "WOMEN_BANNER") {
                return b.type === "WOMEN" || b.type === "WOMEN_BANNER";
              }
              if (typeUpper === "MEN" || typeUpper === "MEN_BANNER") {
                return b.type === "MEN" || b.type === "MEN_BANNER";
              }
              return b.type === typeUpper;
            }
            return b.isActive;
          })
        );
      }
    }

    // Populate MARQUEE from real database coupons ONLY when no MARQUEE banners are stored yet
    let marqueeBanners = banners.filter((b: any) => b.type === "MARQUEE");
    if (
      marqueeBanners.length === 0 &&
      (!type || String(type).toUpperCase() === "MARQUEE")
    ) {
      try {
        const configuredSetting = await prisma.setting
          .findUnique({ where: { key: "home_marquee_configured" } })
          .catch(() => null);
        const explicitlyEmpty = Boolean((configuredSetting?.value as any)?.explicitlyEmpty);
        if (!explicitlyEmpty) {
          const activeCoupons = await prisma.coupon.findMany({
            where: { isActive: true },
            orderBy: { createdAt: "desc" },
            take: 10,
          });
          marqueeBanners = activeCoupons.map((c: any, idx: number) => ({
            id: `coupon-${c.id}`,
            title: c.description
              ? `${c.title} — ${c.description}`
              : c.title,
            subtitle: null,
            type: "MARQUEE",
            image: "",
            link: "/top-deals",
            ctaText: "Claim Offer",
            badge: c.festivalName || c.badge || "SPECIAL OFFER",
            discount: c.code,
            position: idx + 1,
            isActive: true,
          }));
        }
      } catch (marqueeErr: any) {
        console.warn("[Marquee DB Fallback Warning]:", marqueeErr.message);
      }
    }

    // Group banners by type for easy frontend consumption
    const topDealsList = banners.filter((b: any) => b.type === "TOP_DEALS");
    const categoryGridList = banners.filter((b: any) => b.type === "CATEGORY_GRID" || b.type === "AD_DOUBLE");
    const womenBanners = banners.filter((b: any) => b.type === "WOMEN" || b.type === "WOMEN_BANNER");
    const menBanners = banners.filter((b: any) => b.type === "MEN" || b.type === "MEN_BANNER");

    const grouped = {
      hero: banners.filter((b: any) => b.type === "HERO"),
      marquee: marqueeBanners,
      categoryGrid: categoryGridList.length > 0 ? categoryGridList : filterOutDummy(FALLBACK_BANNERS.filter((b: any) => b.type === "CATEGORY_GRID")),
      adDouble: banners.filter((b: any) => b.type === "AD_DOUBLE"),
      adSingle: banners.filter((b: any) => b.type === "AD_SINGLE"),
      promoTop: banners.filter((b: any) => b.type === "PROMO_TOP"),
      braceletHotsell: banners.filter((b: any) => b.type === "BRACELET_HOTSELL"),
      dropCut: banners.filter((b: any) => b.type === "DROP_CUT"),
      topDeals: topDealsList.length > 0 ? topDealsList : filterOutDummy(FALLBACK_BANNERS.filter((b: any) => b.type === "TOP_DEALS")),
      women: womenBanners.length > 0 ? womenBanners : filterOutDummy(FALLBACK_BANNERS.filter((b: any) => b.type === "WOMEN")),
      men: menBanners.length > 0 ? menBanners : filterOutDummy(FALLBACK_BANNERS.filter((b: any) => b.type === "MEN")),
      all: banners,
    };

    if (type) {
      const typeUpper = String(type).toUpperCase();
      let filtered =
        typeUpper === "MARQUEE"
          ? marqueeBanners
          : banners.filter((b: any) => {
              if (typeUpper === "WOMEN" || typeUpper === "WOMEN_BANNER") {
                return b.type === "WOMEN" || b.type === "WOMEN_BANNER";
              }
              if (typeUpper === "MEN" || typeUpper === "MEN_BANNER") {
                return b.type === "MEN" || b.type === "MEN_BANNER";
              }
              return b.type === typeUpper;
            });

      if (filtered.length === 0 && (typeUpper === "CATEGORY_GRID" || typeUpper === "AD_DOUBLE")) {
        filtered = banners.filter((b: any) => b.type === "CATEGORY_GRID" || b.type === "AD_DOUBLE");
      }
      if (filtered.length === 0 && typeUpper === "CATEGORY_GRID") {
        filtered = filterOutDummy(FALLBACK_BANNERS.filter((b: any) => b.type === "CATEGORY_GRID"));
      }
      if (filtered.length === 0 && (typeUpper === "WOMEN" || typeUpper === "WOMEN_BANNER")) {
        filtered = filterOutDummy(FALLBACK_BANNERS.filter((b: any) => b.type === "WOMEN"));
      }
      if (filtered.length === 0 && (typeUpper === "MEN" || typeUpper === "MEN_BANNER")) {
        filtered = filterOutDummy(FALLBACK_BANNERS.filter((b: any) => b.type === "MEN"));
      }

      res.status(200).json({
        success: true,
        banners: filtered,
        grouped,
        all: banners,
      });
      return;
    }

    res.status(200).json({ success: true, banners: grouped, all: banners });
  } catch (error: any) {
    console.error("[Get Banners Error]:", error);
    // Return fallback grouped banners to prevent storefront 500 crashes
    const safeFallback = filterOutDummy(FALLBACK_BANNERS);
    const fallbackGrouped = {
      hero: safeFallback.filter((b: any) => b.type === "HERO"),
      marquee: [],
      adDouble: safeFallback.filter((b: any) => b.type === "AD_DOUBLE"),
      adSingle: [],
      promoTop: safeFallback.filter((b: any) => b.type === "PROMO_TOP"),
      braceletHotsell: [],
      dropCut: [],
      topDeals: safeFallback.filter((b: any) => b.type === "TOP_DEALS"),
      women: safeFallback.filter((b: any) => b.type === "WOMEN"),
      men: safeFallback.filter((b: any) => b.type === "MEN"),
      all: safeFallback,
    };
    if (req.query.type) {
      const typeUpper = String(req.query.type).toUpperCase();
      let filtered = safeFallback.filter((b: any) => {
        if (typeUpper === "WOMEN" || typeUpper === "WOMEN_BANNER") return b.type === "WOMEN" || b.type === "WOMEN_BANNER";
        if (typeUpper === "MEN" || typeUpper === "MEN_BANNER") return b.type === "MEN" || b.type === "MEN_BANNER";
        return b.type === typeUpper;
      });
      res.status(200).json({ success: true, banners: filtered, grouped: fallbackGrouped, all: safeFallback, isFallback: true });
      return;
    }
    res.status(200).json({ success: true, banners: fallbackGrouped, all: safeFallback, isFallback: true });
  }
};

export const createBannerDirect = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      title,
      subtitle,
      type = "TOP_DEALS",
      image,
      mobileImage,
      link = "/women",
      ctaText = "SHOP NOW",
      badge,
      discount,
      position = 0,
      isActive = true,
    } = req.body;

    if (!title || !image) {
      res.status(400).json({ success: false, message: "Title and Image are required for banner slide." });
      return;
    }

    const banner = await prisma.banner.create({
      data: {
        title: String(title).trim(),
        subtitle: subtitle ? String(subtitle).trim() : null,
        type: String(type).toUpperCase(),
        image: String(image).trim(),
        mobileImage: mobileImage ? String(mobileImage).trim() : null,
        link: String(link).trim(),
        ctaText: String(ctaText).trim(),
        badge: badge ? String(badge).trim() : null,
        discount: discount ? String(discount).trim() : null,
        position: Number(position) || 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    res.status(201).json({ success: true, message: "Banner slide created successfully.", banner });
  } catch (error: any) {
    console.error("[Create Banner Direct Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to create banner slide." });
  }
};

export const deleteBannerDirect = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await prisma.banner.delete({ where: { id } });
    res.status(200).json({ success: true, message: "Banner slide deleted successfully." });
  } catch (error: any) {
    console.error("[Delete Banner Direct Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to delete banner slide." });
  }
};

export const syncHeroBanners = async (req: Request, res: Response): Promise<void> => {
  try {
    const { slides } = req.body;
    if (!Array.isArray(slides)) {
      res.status(400).json({ success: false, message: "slides array is required." });
      return;
    }

    // Delete existing HERO banners and any dummy woman banners
    await prisma.banner.deleteMany({
      where: {
        OR: [
          { type: "HERO" },
          { image: { contains: "hero_woman" } },
          { mobileImage: { contains: "hero_woman" } },
          { title: { contains: "Woman In Golden Rings", mode: "insensitive" } },
        ],
      },
    });

    const validSlides = slides.filter(
      (s: any) =>
        s.image &&
        !s.image.includes("hero_woman") &&
        !s.title?.includes("Woman In Golden Rings")
    );

    const created = [];
    for (let i = 0; i < validSlides.length; i++) {
      const s = validSlides[i];
      const b = await prisma.banner.create({
        data: {
          title: s.title || `Hero Slide ${i + 1}`,
          subtitle: s.subtitle || null,
          type: "HERO",
          image: s.image,
          mobileImage: s.mobileImage || null,
          link: s.link || s.buttonLink || "/women",
          ctaText: s.ctaText || s.buttonText || "SHOP NOW",
          badge: s.badge || s.eyebrow || null,
          position: i + 1,
          isActive: s.isActive !== false,
        },
      });
      created.push(b);
    }

    res.status(200).json({
      success: true,
      message: "Hero banners synchronized to database successfully.",
      banners: created,
    });
  } catch (error: any) {
    console.error("[Sync Hero Banners Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to sync hero banners." });
  }
};

export const syncTopDeals = async (req: Request, res: Response): Promise<void> => {
  try {
    const { slides, festivalName, endDate, enabled } = req.body;

    if (Array.isArray(slides)) {
      // Delete existing TOP_DEALS banners
      await prisma.banner.deleteMany({
        where: { type: "TOP_DEALS" },
      });

      const validSlides = slides.filter(
        (s: any) =>
          s.image &&
          !s.image.includes("hero_woman") &&
          !s.title?.includes("Woman In Golden Rings")
      );

      for (let i = 0; i < validSlides.length; i++) {
        const s = validSlides[i];
        await prisma.banner.create({
          data: {
            title: s.title || `Top Deal ${i + 1}`,
            subtitle: s.subtitle || s.alt || null,
            type: "TOP_DEALS",
            image: s.image,
            mobileImage: s.mobileImage || null,
            link: s.link || "/women",
            ctaText: s.ctaText || "SHOP NOW",
            badge: s.badge || "LIMITED DEAL",
            discount: s.discount || null,
            position: i + 1,
            isActive: true,
          },
        });
      }
    }

    if (festivalName || endDate !== undefined) {
      await prisma.setting.upsert({
        where: { key: "top_deals_config" },
        update: {
          value: {
            festivalName: festivalName || "Diwali Festival of Lights",
            endDate: endDate || null,
            enabled: enabled !== false,
            updatedAt: new Date().toISOString(),
          },
        },
        create: {
          key: "top_deals_config",
          value: {
            festivalName: festivalName || "Diwali Festival of Lights",
            endDate: endDate || null,
            enabled: enabled !== false,
            updatedAt: new Date().toISOString(),
          },
          description: "Top deals festival countdown and timing configuration",
        },
      });
    }

    const currentTopDeals = await prisma.banner.findMany({
      where: { type: "TOP_DEALS" },
      orderBy: { position: "asc" },
    });

    res.status(200).json({
      success: true,
      message: "Top deals synchronized to database successfully.",
      banners: currentTopDeals,
    });
  } catch (error: any) {
    console.error("[Sync Top Deals Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to sync top deals." });
  }
};

export const syncCategoryGrid = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cards } = req.body;

    if (!Array.isArray(cards)) {
      res.status(400).json({ success: false, message: "Cards array is required." });
      return;
    }

    // Delete existing CATEGORY_GRID banners
    await prisma.banner.deleteMany({
      where: { type: "CATEGORY_GRID" },
    });

    const created = [];
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const banner = await prisma.banner.create({
        data: {
          title: c.title || `Category Tile ${i + 1}`,
          subtitle: c.subtitle || null,
          type: "CATEGORY_GRID",
          image: c.image || "/images/category_rings.jpg",
          link: c.link || "/women",
          ctaText: c.cta || "SHOP NOW",
          position: i + 1,
          isActive: true,
        },
      });
      created.push(banner);
    }

    res.status(200).json({
      success: true,
      message: "Category showcase grid synchronized to database successfully.",
      banners: created,
    });
  } catch (error: any) {
    console.error("[Sync Category Grid Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to sync category grid." });
  }
};

export const syncAdDouble = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cards } = req.body;

    if (!Array.isArray(cards)) {
      res.status(400).json({ success: false, message: "Cards array is required." });
      return;
    }

    // Delete existing AD_DOUBLE banners
    await prisma.banner.deleteMany({
      where: { type: "AD_DOUBLE" },
    });

    const created = [];
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const banner = await prisma.banner.create({
        data: {
          title: c.title || (i === 0 ? "Women's Rose Gold Necklace" : "Rose Gold Ring For Women"),
          subtitle: c.subtitle || null,
          type: "AD_DOUBLE",
          image: c.image || (i === 0 ? "/images/ad_banner_necklace_full.jpg" : "/images/ad_banner_ring_full.jpg"),
          link: c.link || (i === 0 ? "/women?category=Necklaces%20%26%20Pendants" : "/women?category=Diamond%20Rings"),
          ctaText: c.cta || "SHOP NOW",
          position: i + 1,
          isActive: true,
        },
      });
      created.push(banner);
    }

    res.status(200).json({
      success: true,
      message: "Double ad promotional banners synchronized to database successfully.",
      banners: created,
    });
  } catch (error: any) {
    console.error("[Sync Ad Double Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to sync double ad banners." });
  }
};

export const syncWeeklyBanner = async (req: Request, res: Response): Promise<void> => {
  try {
    const { banner } = req.body;
    if (!banner) {
      res.status(400).json({ success: false, message: "Banner data is required." });
      return;
    }

    await prisma.banner.deleteMany({
      where: { type: "BRACELET_HOTSELL" },
    });

    const created = await prisma.banner.create({
      data: {
        title: banner.title || "Rose Gold With Diamond Hotsell Bracelet",
        subtitle: banner.subtitle || "DIAMOND BRACELETS",
        type: "BRACELET_HOTSELL",
        image: banner.image || "/images/bracelet_hotsell_banner.jpg",
        link: banner.link || "/women?category=Diamond%20Bracelets",
        ctaText: banner.cta || "SHOP NOW",
        position: 1,
        isActive: true,
      },
    });

    res.status(200).json({
      success: true,
      message: "Weekly highlight banner synchronized to database successfully.",
      banner: created,
    });
  } catch (error: any) {
    console.error("[Sync Weekly Banner Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to sync weekly banner." });
  }
};

export const syncWomenBanners = async (req: Request, res: Response): Promise<void> => {
  try {
    const { slides, pageConfig } = req.body;
    if (!Array.isArray(slides)) {
      res.status(400).json({ success: false, message: "slides array is required." });
      return;
    }

    // Delete existing WOMEN banners
    await prisma.banner.deleteMany({
      where: {
        OR: [{ type: "WOMEN" }, { type: "WOMEN_BANNER" }],
      },
    });

    const created = [];
    for (let i = 0; i < slides.length; i++) {
      const s = slides[i];
      if (!s.image) continue;
      const b = await prisma.banner.create({
        data: {
          title: s.title || s.alt || `Women Banner Slide ${i + 1}`,
          subtitle: s.subtitle || null,
          type: "WOMEN",
          image: String(s.image).trim(),
          mobileImage: s.mobileImage ? String(s.mobileImage).trim() : null,
          link: s.link ? String(s.link).trim() : "/women",
          ctaText: s.ctaText ? String(s.ctaText).trim() : "SHOP NOW",
          badge: s.badge ? String(s.badge).trim() : null,
          position: i + 1,
          isActive: s.isActive !== false,
        },
      });
      created.push(b);
    }

    // Also persist full page config if supplied
    if (pageConfig) {
      await prisma.setting.upsert({
        where: { key: "womens_page_config" },
        update: {
          value: {
            ...pageConfig,
            promoBanner: {
              ...pageConfig.promoBanner,
              slides: created.map((b) => ({
                id: b.id,
                image: b.image,
                link: b.link,
                alt: b.title,
              })),
            },
            updatedAt: new Date().toISOString(),
          },
        },
        create: {
          key: "womens_page_config",
          value: {
            ...pageConfig,
            promoBanner: {
              ...pageConfig.promoBanner,
              slides: created.map((b) => ({
                id: b.id,
                image: b.image,
                link: b.link,
                alt: b.title,
              })),
            },
            updatedAt: new Date().toISOString(),
          },
          description: "Women's collection page live configuration",
        },
      });
    }

    res.status(200).json({
      success: true,
      message: "Women collection banners synchronized to database successfully.",
      banners: created,
    });
  } catch (error: any) {
    console.error("[Sync Women Banners Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to sync women banners." });
  }
};

export const syncMenBanners = async (req: Request, res: Response): Promise<void> => {
  try {
    const { slides, pageConfig } = req.body;
    if (!Array.isArray(slides)) {
      res.status(400).json({ success: false, message: "slides array is required." });
      return;
    }

    // Delete existing MEN banners
    await prisma.banner.deleteMany({
      where: {
        OR: [{ type: "MEN" }, { type: "MEN_BANNER" }],
      },
    });

    const created = [];
    for (let i = 0; i < slides.length; i++) {
      const s = slides[i];
      if (!s.image) continue;
      const b = await prisma.banner.create({
        data: {
          title: s.title || s.alt || `Men Banner Slide ${i + 1}`,
          subtitle: s.subtitle || null,
          type: "MEN",
          image: String(s.image).trim(),
          mobileImage: s.mobileImage ? String(s.mobileImage).trim() : null,
          link: s.link ? String(s.link).trim() : "/men",
          ctaText: s.ctaText ? String(s.ctaText).trim() : "SHOP NOW",
          badge: s.badge ? String(s.badge).trim() : null,
          position: i + 1,
          isActive: s.isActive !== false,
        },
      });
      created.push(b);
    }

    // Also persist full page config if supplied
    if (pageConfig) {
      await prisma.setting.upsert({
        where: { key: "mens_page_config" },
        update: {
          value: {
            ...pageConfig,
            promoBanner: {
              ...pageConfig.promoBanner,
              slides: created.map((b) => ({
                id: b.id,
                image: b.image,
                link: b.link,
                alt: b.title,
              })),
            },
            updatedAt: new Date().toISOString(),
          },
        },
        create: {
          key: "mens_page_config",
          value: {
            ...pageConfig,
            promoBanner: {
              ...pageConfig.promoBanner,
              slides: created.map((b) => ({
                id: b.id,
                image: b.image,
                link: b.link,
                alt: b.title,
              })),
            },
            updatedAt: new Date().toISOString(),
          },
          description: "Men's collection page live configuration",
        },
      });
    }

    res.status(200).json({
      success: true,
      message: "Men collection banners synchronized to database successfully.",
      banners: created,
    });
  } catch (error: any) {
    console.error("[Sync Men Banners Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to sync men banners." });
  }
};

export const syncMarquee = async (req: Request, res: Response): Promise<void> => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) {
      res.status(400).json({ success: false, message: "items array is required." });
      return;
    }

    // Delete existing MARQUEE records
    await prisma.banner.deleteMany({
      where: { type: "MARQUEE" },
    });

    const validItems = items.filter(
      (item: any) => item && typeof item.headline === "string" && item.headline.trim().length > 0
    );

    const created = [];
    for (let i = 0; i < validItems.length; i++) {
      const m = validItems[i];
      const banner = await prisma.banner.create({
        data: {
          title: String(m.headline).trim(),
          subtitle: null,
          type: "MARQUEE",
          image: "",
          link: m.linkHref ? String(m.linkHref).trim() : "/women",
          ctaText: m.linkLabel ? String(m.linkLabel).trim() : "",
          badge: m.categoryTag ? String(m.categoryTag).trim() : null,
          discount: m.couponCode ? String(m.couponCode).trim().toUpperCase() : null,
          position: i + 1,
          isActive: true,
        },
      });
      created.push(banner);
    }

    await prisma.setting.upsert({
      where: { key: "home_marquee_configured" },
      update: {
        value: {
          explicitlyEmpty: created.length === 0,
          count: created.length,
          updatedAt: new Date().toISOString(),
        },
      },
      create: {
        key: "home_marquee_configured",
        value: {
          explicitlyEmpty: created.length === 0,
          count: created.length,
          updatedAt: new Date().toISOString(),
        },
        description: "Tracks whether admin explicitly configured storefront marquee",
      },
    });

    res.status(200).json({
      success: true,
      message: "Marquee announcements synchronized to database successfully.",
      banners: created,
    });
  } catch (error: any) {
    console.error("[Sync Marquee Error]:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to sync marquee." });
  }
};

const DEFAULT_GIFTS_CONFIG = {
  herBannerEnabled: true,
  himBannerEnabled: true,
  herTabLabel: "FOR HER",
  himTabLabel: "FOR HIM",
  herStripText: "Curated Diamond Solitaires, Earrings & Heirloom Gifts For Her",
  himStripText: "Signature Signet Rings, Chains & Architectural Gifts For Him",
};

const replaceBannerGroup = async (
  type: string,
  slides: any[],
  defaultLink: string,
  titlePrefix: string
) => {
  await prisma.banner.deleteMany({ where: { type } });
  const created = [];
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    if (!s?.image) continue;
    const b = await prisma.banner.create({
      data: {
        title: s.title || s.alt || `${titlePrefix} Banner Slide ${i + 1}`,
        subtitle: s.subtitle || null,
        type,
        image: String(s.image).trim(),
        mobileImage: s.mobileImage ? String(s.mobileImage).trim() : null,
        link: s.link ? String(s.link).trim() : defaultLink,
        ctaText: s.ctaText ? String(s.ctaText).trim() : "SHOP NOW",
        badge: s.badge ? String(s.badge).trim() : null,
        position: i + 1,
        isActive: s.isActive !== false,
      },
    });
    created.push(b);
  }
  return created;
};

export const getGiftsPageConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    const [setting, giftBanners] = await Promise.all([
      prisma.setting.findUnique({ where: { key: "gifts_page_config" } }).catch(() => null),
      prisma.banner
        .findMany({
          where: { type: { in: ["GIFT_HER", "GIFT_HIM"] }, isActive: true },
          orderBy: { position: "asc" },
        })
        .catch(() => []),
    ]);

    const stored = (setting?.value as Record<string, any>) || {};
    const herBanners = giftBanners.filter((b: any) => b.type === "GIFT_HER");
    const himBanners = giftBanners.filter((b: any) => b.type === "GIFT_HIM");

    const mapBannerToSlide = (b: any) => ({
      id: b.id,
      image: b.image,
      link: b.link,
      alt: b.title,
    });

    const config = {
      ...DEFAULT_GIFTS_CONFIG,
      ...stored,
      herSlides:
        herBanners.length > 0
          ? herBanners.map(mapBannerToSlide)
          : Array.isArray(stored.herSlides)
          ? stored.herSlides
          : [],
      himSlides:
        himBanners.length > 0
          ? himBanners.map(mapBannerToSlide)
          : Array.isArray(stored.himSlides)
          ? stored.himSlides
          : [],
    };

    res.status(200).json({
      success: true,
      config,
      herBanners,
      himBanners,
    });
  } catch (error: any) {
    console.error("[Get Gifts Config Error]:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to load gifts page config.",
    });
  }
};

export const syncGiftsBanners = async (req: Request, res: Response): Promise<void> => {
  try {
    const { herSlides = [], himSlides = [], config = {} } = req.body || {};
    if (!Array.isArray(herSlides) || !Array.isArray(himSlides)) {
      res.status(400).json({
        success: false,
        message: "herSlides and himSlides arrays are required.",
      });
      return;
    }

    const [createdHer, createdHim] = await Promise.all([
      replaceBannerGroup("GIFT_HER", herSlides, "/gifts/for-her", "Gifts For Her"),
      replaceBannerGroup("GIFT_HIM", himSlides, "/gifts/for-him", "Gifts For Him"),
    ]);

    const savedValue = {
      ...DEFAULT_GIFTS_CONFIG,
      ...config,
      herSlides: createdHer.map((b) => ({
        id: b.id,
        image: b.image,
        link: b.link,
        alt: b.title,
      })),
      himSlides: createdHim.map((b) => ({
        id: b.id,
        image: b.image,
        link: b.link,
        alt: b.title,
      })),
      updatedAt: new Date().toISOString(),
    };

    await prisma.setting.upsert({
      where: { key: "gifts_page_config" },
      update: { value: savedValue },
      create: {
        key: "gifts_page_config",
        value: savedValue,
        description: "Gifts page (For Her & For Him) banners and copy configuration",
      },
    });

    res.status(200).json({
      success: true,
      message: "Gifts page banners and configuration published successfully.",
      config: savedValue,
      herBanners: createdHer,
      himBanners: createdHim,
    });
  } catch (error: any) {
    console.error("[Sync Gifts Banners Error]:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to sync gifts page.",
    });
  }
};



