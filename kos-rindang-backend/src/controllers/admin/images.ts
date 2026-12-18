import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { PresignRoomImageInput } from "@/schemas/images";
import * as adminImagesService from "@/services/admin/images";

export const presignRoomImage: RequestHandler<{}, {}, PresignRoomImageInput> = async (req, res) => {
  const data = await adminImagesService.presignRoomImage(req.body);
  sendOk(res, "URL unggah gambar berhasil dibuat", data);
};
