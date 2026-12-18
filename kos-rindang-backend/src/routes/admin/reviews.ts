import { Router } from "express";

import * as adminReviewsController from "@/controllers/admin/reviews";
import { requireAdmin } from "@/middleware/requireAdmin";

const router = Router();

router.use(requireAdmin);

router.get("/", adminReviewsController.listReviews);
router.post("/backfill-sentiment", adminReviewsController.backfillReviewSentiment);

export default router;
