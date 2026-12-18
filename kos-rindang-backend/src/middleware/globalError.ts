import type { NextFunction, Request, Response } from "express";

import { AppError } from "@/lib/errors";
import { sendError } from "@/lib/http";
import { logger } from "@/lib/logger";

const globalErrMiddleware = (err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.status, err.code, err.message, err.details);
    return;
  }

  logger.error(err);
  sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred");
};

export default globalErrMiddleware;
