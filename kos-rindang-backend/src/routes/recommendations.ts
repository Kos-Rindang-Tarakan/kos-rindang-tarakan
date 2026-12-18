import { Router } from "express";

import * as recommendationsController from "@/controllers/recommendations";
import { validate } from "@/middleware/validate";
import { createRecommendationBodySchema } from "@/schemas/recommendations";

const router = Router();

router.post("/", validate({ body: createRecommendationBodySchema }), recommendationsController.getRecommendations);

export default router;
