import { Router } from "express";

import * as whatsappController from "@/controllers/whatsapp";
import { verifyWahaWebhook } from "@/middleware/verifyWahaWebhook";

const router = Router();

router.post("/", verifyWahaWebhook, whatsappController.handleWhatsAppWebhook);

export default router;
