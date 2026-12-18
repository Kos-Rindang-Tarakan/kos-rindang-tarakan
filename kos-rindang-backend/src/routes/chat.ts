import { Router } from "express";

import * as chatController from "@/controllers/chat";
import { validate } from "@/middleware/validate";
import { createChatBodySchema } from "@/schemas/chat";

const router = Router();

router.post("/", validate({ body: createChatBodySchema }), chatController.sendChatMessage);

export default router;
