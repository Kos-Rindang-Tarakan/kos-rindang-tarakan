import { Router } from "express";

import * as healthController from "@/controllers/health";

const router = Router();

router.get("/", healthController.getHealth);

export default router;
