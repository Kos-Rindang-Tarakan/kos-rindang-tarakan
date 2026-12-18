import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { CreateRoomInput, UpdateRoomInput } from "@/schemas/rooms";
import * as adminRoomsService from "@/services/admin/rooms";

export const createRoom: RequestHandler<{}, {}, CreateRoomInput> = async (req, res) => {
  const data = await adminRoomsService.createRoom(req.body);
  sendOk(res, "Tipe kamar baru berhasil ditambahkan", data, 201);
};

export const updateRoom: RequestHandler<{ id: string }, {}, UpdateRoomInput> = async (req, res) => {
  const data = await adminRoomsService.updateRoom(req.params.id, req.body);
  sendOk(res, "Data tipe kamar berhasil diperbarui", data);
};

export const deleteRoom: RequestHandler<{ id: string }> = async (req, res) => {
  const data = await adminRoomsService.deleteRoom(req.params.id);
  sendOk(res, "Tipe kamar berhasil dihapus", data);
};
