import { type Response } from "express";

import { type ErrorCode } from "@/lib/errors";

export interface SuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

export interface ErrorEnvelope {
  success: false;
  message: string;
  data: {
    code: ErrorCode;
    details?: unknown;
  };
}

export function sendOk<T>(res: Response, message: string, data: T, status = 200): void {
  res.status(status).json({ success: true, message, data } satisfies SuccessEnvelope<T>);
}

export function sendError(res: Response, status: number, code: ErrorCode, message: string, details?: unknown): void {
  res.status(status).json({
    success: false,
    message,
    data: details === undefined ? { code } : { code, details }
  } satisfies ErrorEnvelope);
}
