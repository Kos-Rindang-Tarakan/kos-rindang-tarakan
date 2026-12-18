import { Router } from "express";

import * as reviewsController from "@/controllers/reviews";
import { validate } from "@/middleware/validate";
import { createReviewBodySchema } from "@/schemas/reviews";

const router = Router();

router.post("/", validate({ body: createReviewBodySchema }), reviewsController.submitReview);

export default router;
