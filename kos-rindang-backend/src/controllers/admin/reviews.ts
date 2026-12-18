import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import * as adminReviewsService from "@/services/admin/reviews";

export const listReviews: RequestHandler = async (_req, res) => {
  const data = await adminReviewsService.listReviews();
  sendOk(res, "Data analitik sentimen ulasan berhasil diambil", data);
};

export const backfillReviewSentiment: RequestHandler = async (_req, res) => {
  const data = await adminReviewsService.backfillReviewSentiment();
  sendOk(res, "Backfill sentimen ulasan selesai", data);
};
