import { Router } from "express";
import {
  getProducts,
  getMensProducts,
  getWomensProducts,
  getProductByIdOrSlug,
  getRelatedProducts,
  getCategories,
  getProductReviews,
  createProductReview,
} from "../controllers/productController";
import { protect } from "../middleware/auth";

const router = Router();

router.get("/", getProducts);
router.get("/men", getMensProducts);
router.get("/women", getWomensProducts);
router.get("/categories", getCategories);
router.get("/:idOrSlug/reviews", getProductReviews);
router.post("/:idOrSlug/reviews", protect, createProductReview);
router.get("/:idOrSlug/related", getRelatedProducts);
router.get("/:idOrSlug", getProductByIdOrSlug);

export default router;

