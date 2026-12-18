import { Router } from "express";

import * as adminAddonsController from "@/controllers/admin/addons";
import { requireAdmin } from "@/middleware/requireAdmin";
import { validate } from "@/middleware/validate";
import { addonIdParamsSchema, createAddonBodySchema, updateAddonBodySchema } from "@/schemas/addons";

const router = Router();

router.use(requireAdmin);

router.post("/", validate({ body: createAddonBodySchema }), adminAddonsController.createAddon);
router.patch(
  "/:id",
  validate({ params: addonIdParamsSchema, body: updateAddonBodySchema }),
  adminAddonsController.updateAddon
);
router.delete("/:id", validate({ params: addonIdParamsSchema }), adminAddonsController.deleteAddon);

export default router;
