import { Router } from "express";

import * as roomsController from "@/controllers/rooms";
import * as roomUnitsController from "@/controllers/roomUnits";
import { validate } from "@/middleware/validate";
import {
  calculateBodySchema,
  compareRoomsQuerySchema,
  listRoomsQuerySchema,
  roomIdParamsSchema
} from "@/schemas/rooms";

const router = Router();

router.get("/", validate({ query: listRoomsQuerySchema }), roomsController.listRooms);
router.get("/compare", validate({ query: compareRoomsQuerySchema }), roomsController.compareRooms);
router.post("/calculate", validate({ body: calculateBodySchema }), roomsController.calculateEstimate);
router.get("/:id", validate({ params: roomIdParamsSchema }), roomsController.getRoom);
router.get("/:id/units", validate({ params: roomIdParamsSchema }), roomUnitsController.listRoomUnits);

export default router;
