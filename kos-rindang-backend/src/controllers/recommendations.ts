import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { CreateRecommendationInput } from "@/schemas/recommendations";
import * as recommendationsService from "@/services/recommendations";

export const getRecommendations: RequestHandler<{}, {}, CreateRecommendationInput> = async (req, res) => {
  const data = await recommendationsService.getRecommendations(req.body);
  sendOk(res, "Rekomendasi kamar berhasil dihasilkan", data);
};
