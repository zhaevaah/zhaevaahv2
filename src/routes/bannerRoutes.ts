import { Router } from "express";
import {
  getBanners,
  createBannerDirect,
  deleteBannerDirect,
  syncHeroBanners,
  syncTopDeals,
  syncCategoryGrid,
  syncAdDouble,
  syncWeeklyBanner,
  syncWomenBanners,
  syncMenBanners,
  syncMarquee,
  getGiftsPageConfig,
  syncGiftsBanners,
} from "../controllers/bannerController";

const router = Router();

router.get("/", getBanners);
router.get("/gifts-config", getGiftsPageConfig);
router.post("/admin", createBannerDirect);
router.delete("/admin/:id", deleteBannerDirect);
router.post("/sync-hero", syncHeroBanners);
router.post("/sync-top-deals", syncTopDeals);
router.post("/sync-category-grid", syncCategoryGrid);
router.post("/sync-ad-double", syncAdDouble);
router.post("/sync-weekly-banner", syncWeeklyBanner);
router.post("/sync-women", syncWomenBanners);
router.post("/sync-men", syncMenBanners);
router.post("/sync-gifts", syncGiftsBanners);
router.post("/sync-marquee", syncMarquee);

export default router;

