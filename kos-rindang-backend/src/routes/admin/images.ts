import { Router } from "express";

import * as adminImagesController from "@/controllers/admin/images";
import { requireAdmin } from "@/middleware/requireAdmin";
import { validate } from "@/middleware/validate";
import { presignRoomImageBodySchema } from "@/schemas/images";

const router = Router();

router.use(requireAdmin);

router.post("/presign", validate({ body: presignRoomImageBodySchema }), adminImagesController.presignRoomImage);

export default router;
