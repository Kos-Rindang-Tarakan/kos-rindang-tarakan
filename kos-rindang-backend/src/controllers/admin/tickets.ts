import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import * as adminTicketsService from "@/services/admin/tickets";

export const listTickets: RequestHandler = async (_req, res) => {
  const data = await adminTicketsService.listTickets();
  sendOk(res, "Daftar tiket keluhan berhasil diambil", data);
};

export const resolveTicket: RequestHandler<{ id: string }> = async (req, res) => {
  const data = await adminTicketsService.resolveTicket(req.params.id);
  sendOk(res, "Tiket keluhan ditandai selesai", data);
};
