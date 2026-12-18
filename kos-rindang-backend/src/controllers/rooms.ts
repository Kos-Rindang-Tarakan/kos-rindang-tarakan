import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { CalculateInput, CompareRoomsInput, ListRoomsInput } from "@/schemas/rooms";
import * as roomsService from "@/services/rooms";

export const listRooms: RequestHandler<{}, {}, {}, ListRoomsInput> = async (req, res) => {
  const data = await roomsService.listRooms(req.query);
  sendOk(res, "Daftar tipe kamar berhasil diambil", data);
};

export const getRoom: RequestHandler<{ id: string }> = async (req, res) => {
  const data = await roomsService.getRoom(req.params.id);
  sendOk(res, "Detail kamar ditemukan", data);
};

export const compareRooms: RequestHandler<{}, {}, {}, CompareRoomsInput> = async (req, res) => {
  const data = await roomsService.compareRooms(req.query);
  sendOk(res, "Data perbandingan kamar berhasil dimuat", data);
};

export const calculateEstimate: RequestHandler<{}, {}, CalculateInput> = async (req, res) => {
  const data = await roomsService.calculateEstimate(req.body);
  sendOk(res, "Simulasi biaya berhasil dihitung", data);
};
