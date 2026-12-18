import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { CreateReviewInput } from "@/schemas/reviews";
import * as reviewsService from "@/services/reviews";

export const submitReview: RequestHandler<{}, {}, CreateReviewInput> = async (req, res) => {
  const data = await reviewsService.submitReview(req.body);
  sendOk(res, "Terima kasih! Ulasan Anda telah tersimpan untuk evaluasi internal pengelola.", data, 201);
};
