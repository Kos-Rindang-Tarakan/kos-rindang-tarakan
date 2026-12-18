import type { RequestHandler } from "express";

import { sendOk } from "@/lib/http";
import type { AnalyticsForecastQuery } from "@/schemas/analytics";
import * as adminAnalyticsService from "@/services/admin/analytics";

export const getAnalyticsKpi: RequestHandler = async (_req, res) => {
  const data = await adminAnalyticsService.getAnalyticsKpi();
  sendOk(res, "Ringkasan KPI berhasil diambil", data);
};

export const getOccupancyForecast: RequestHandler<{}, {}, {}, Record<string, string | string[] | undefined>> = async (
  req,
  res
) => {
  const data = await adminAnalyticsService.getOccupancyForecast(
    (req.query as unknown as AnalyticsForecastQuery).months_ahead
  );
  sendOk(res, "Prediksi okupansi berhasil dimuat", data);
};
