import { Router } from "express";
import { reviewController } from "../controllers/review.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(reviewController.list));
router.post("/", asyncHandler(reviewController.create));

router.post("/:id/restore", asyncHandler(reviewController.restore));

router.get("/:id", asyncHandler(reviewController.get));
router.put("/:id", asyncHandler(reviewController.update));
router.delete("/:id", asyncHandler(reviewController.remove));

export default router;
