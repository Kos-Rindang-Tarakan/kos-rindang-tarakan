import z from "zod";

import { roomUnitStatusEnum } from "@/db/schema/roomUnits";

export const roomUnitParamsSchema = z.object({
  id: z.string().min(1),
  unitId: z.string().min(1)
});

export const createRoomUnitBodySchema = z.object({
  code: z.string().min(1)
});

export const updateRoomUnitBodySchema = z.object({
  code: z.string().min(1).optional(),
  status: z.enum(roomUnitStatusEnum.enumValues).optional()
});

export type CreateRoomUnitInput = z.infer<typeof createRoomUnitBodySchema>;
export type UpdateRoomUnitInput = z.infer<typeof updateRoomUnitBodySchema>;
