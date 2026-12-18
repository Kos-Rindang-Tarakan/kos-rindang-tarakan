import { Router } from "express";

import * as addonsController from "@/controllers/addons";

const router = Router();

router.get("/", addonsController.listAddons);

export default router;
