import { Router } from "express";

import * as adminRoomsController from "@/controllers/admin/rooms";
import * as adminRoomUnitsController from "@/controllers/admin/roomUnits";
import { requireAdmin } from "@/middleware/requireAdmin";
import { validate } from "@/middleware/validate";
import { createRoomBodySchema, roomIdParamsSchema, updateRoomBodySchema } from "@/schemas/rooms";
import { createRoomUnitBodySchema, roomUnitParamsSchema, updateRoomUnitBodySchema } from "@/schemas/roomUnits";

const router = Router();

router.use(requireAdmin);

router.post("/", validate({ body: createRoomBodySchema }), adminRoomsController.createRoom);
router.patch(
  "/:id",
  validate({ params: roomIdParamsSchema, body: updateRoomBodySchema }),
  adminRoomsController.updateRoom
);
router.delete("/:id", validate({ params: roomIdParamsSchema }), adminRoomsController.deleteRoom);
router.get("/:id/units", validate({ params: roomIdParamsSchema }), adminRoomUnitsController.listRoomUnits);
router.post(
  "/:id/units",
  validate({ params: roomIdParamsSchema, body: createRoomUnitBodySchema }),
  adminRoomUnitsController.createRoomUnit
);
router.patch(
  "/:id/units/:unitId",
  validate({ params: roomUnitParamsSchema, body: updateRoomUnitBodySchema }),
  adminRoomUnitsController.updateRoomUnit
);
router.delete(
  "/:id/units/:unitId",
  validate({ params: roomUnitParamsSchema }),
  adminRoomUnitsController.deleteRoomUnit
);

export default router;
