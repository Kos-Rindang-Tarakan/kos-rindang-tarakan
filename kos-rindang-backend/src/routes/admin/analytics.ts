import { Router } from "express";

import * as adminAnalyticsController from "@/controllers/admin/analytics";
import { requireAdmin } from "@/middleware/requireAdmin";
import { validate } from "@/middleware/validate";
import { analyticsForecastQuerySchema } from "@/schemas/analytics";

const router = Router();

router.use(requireAdmin);

router.get("/kpi", adminAnalyticsController.getAnalyticsKpi);
router.get(
  "/forecast",
  validate({ query: analyticsForecastQuerySchema }),
  adminAnalyticsController.getOccupancyForecast
);

export default router;
