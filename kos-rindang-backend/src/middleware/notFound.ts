import type { Request, Response } from "express";

import { sendError } from "@/lib/http";

function notFoundMiddleware(req: Request, res: Response) {
  sendError(res, 404, "RESOURCE_NOT_FOUND", `Route ${req.method} ${req.originalUrl} not found`);
}

export default notFoundMiddleware;
