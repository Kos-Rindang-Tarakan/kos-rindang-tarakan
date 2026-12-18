import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import * as roomUnitsService from "@/services/roomUnits";

export const listRoomUnits: RequestHandler<{ id: string }> = async (req, res) => {
  const data = await roomUnitsService.listRoomUnits(req.params.id);
  sendOk(res, "Daftar unit kamar berhasil diambil", data);
};
