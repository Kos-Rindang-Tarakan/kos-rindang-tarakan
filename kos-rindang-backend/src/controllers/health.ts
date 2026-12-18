import type { RequestHandler } from "express";

import config from "@/config";
import { AppError } from "@/lib/errors";
import { sendOk } from "@/lib/http";
import * as healthService from "@/services/health";

export const getHealth: RequestHandler = async (_req, res) => {
  const report = await healthService.getHealthReport();

  // Exposing error internals is an HTTP concern, not a health-check one,
  // so the dev-only strip happens here, not in the service.
  const data = {
    ...report,
    database: {
      status: report.database.status,
      latencyMs: report.database.latencyMs,
      ...(config.isDev && report.database.error ? { error: report.database.error } : {})
    }
  };

  if (report.status !== "ok") {
    throw new AppError("SERVICE_UNAVAILABLE", "Database is unavailable", data);
  }

  sendOk(res, "App is healthy", data);
};
