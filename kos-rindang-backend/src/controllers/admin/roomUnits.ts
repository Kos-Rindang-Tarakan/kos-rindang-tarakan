import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { CreateRoomUnitInput, UpdateRoomUnitInput } from "@/schemas/roomUnits";
import * as adminRoomUnitsService from "@/services/admin/roomUnits";

export const listRoomUnits: RequestHandler<{ id: string }> = async (req, res) => {
  const data = await adminRoomUnitsService.listRoomUnits(req.params.id);
  sendOk(res, "Daftar unit kamar berhasil diambil", data);
};

export const createRoomUnit: RequestHandler<{ id: string }, {}, CreateRoomUnitInput> = async (req, res) => {
  const data = await adminRoomUnitsService.createRoomUnit(req.params.id, req.body);
  sendOk(res, "Unit kamar baru berhasil ditambahkan", data, 201);
};

export const updateRoomUnit: RequestHandler<{ id: string; unitId: string }, {}, UpdateRoomUnitInput> = async (
  req,
  res
) => {
  const data = await adminRoomUnitsService.updateRoomUnit(req.params.id, req.params.unitId, req.body);
  sendOk(res, "Data unit kamar berhasil diperbarui", data);
};

export const deleteRoomUnit: RequestHandler<{ id: string; unitId: string }> = async (req, res) => {
  const data = await adminRoomUnitsService.deleteRoomUnit(req.params.id, req.params.unitId);
  sendOk(res, "Unit kamar berhasil dihapus", data);
};
