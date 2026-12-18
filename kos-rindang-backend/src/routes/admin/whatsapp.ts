import { Router } from "express";

import * as adminWhatsappController from "@/controllers/admin/whatsapp";
import { requireAdmin } from "@/middleware/requireAdmin";

const router = Router();

router.use(requireAdmin);

router.get("/session", adminWhatsappController.getWhatsAppSession);
router.post("/session", adminWhatsappController.ensureWhatsAppSession);
router.get("/qr", adminWhatsappController.getWhatsAppQr);

export default router;
