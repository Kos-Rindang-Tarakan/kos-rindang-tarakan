import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import * as addonsService from "@/services/addons";

export const listAddons: RequestHandler = async (_req, res) => {
  const data = await addonsService.listAddons();
  sendOk(res, "Daftar add-ons berhasil diambil", data);
};
