import type { NextFunction, Request, Response } from "express";

import config from "@/config";
import { verifyWahaSignature } from "@/lib/webhookSignature";

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

// WAHA deliveries are not our envelope API: failures answer plain JSON.
export function verifyWahaWebhook(req: RawBodyRequest, res: Response, next: NextFunction): void {
  const signature = req.headers["x-webhook-hmac"];

  if (!verifyWahaSignature(req.rawBody, typeof signature === "string" ? signature : undefined, config.waha.apiKey)) {
    res.status(401).json({ received: false });
    return;
  }

  next();
}
