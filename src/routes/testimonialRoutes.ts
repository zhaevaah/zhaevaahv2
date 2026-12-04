import { Router } from "express";
import {
  getTestimonials,
  getAllTestimonialsAdmin,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  seedDefaultTestimonials,
} from "../controllers/testimonialController";

const router = Router();

// Public routes
router.get("/", getTestimonials);

// Admin routes
router.get("/admin", getAllTestimonialsAdmin);
router.post("/", createTestimonial);
router.put("/:id", updateTestimonial);
router.delete("/:id", deleteTestimonial);
router.post("/seed", seedDefaultTestimonials);

export default router;
