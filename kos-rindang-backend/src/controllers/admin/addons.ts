import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { CreateAddonInput, UpdateAddonInput } from "@/schemas/addons";
import * as adminAddonsService from "@/services/admin/addons";

export const createAddon: RequestHandler<{}, {}, CreateAddonInput> = async (req, res) => {
  const data = await adminAddonsService.createAddon(req.body);
  sendOk(res, "Fasilitas tambahan berhasil ditambahkan", data, 201);
};

export const updateAddon: RequestHandler<{ id: string }, {}, UpdateAddonInput> = async (req, res) => {
  const data = await adminAddonsService.updateAddon(req.params.id, req.body);
  sendOk(res, "Fasilitas tambahan berhasil diperbarui", data);
};

export const deleteAddon: RequestHandler<{ id: string }> = async (req, res) => {
  const data = await adminAddonsService.deleteAddon(req.params.id);
  sendOk(res, "Fasilitas tambahan berhasil dihapus", data);
};
