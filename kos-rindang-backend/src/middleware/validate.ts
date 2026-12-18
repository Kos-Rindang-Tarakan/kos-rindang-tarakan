import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

import { AppError } from "@/lib/errors";

export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

type Source = keyof ValidationSchemas;

const SOURCES: readonly Source[] = ["body", "query", "params"];

export function validate(schemas: ValidationSchemas) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const details: Array<{ field: string; issue: string }> = [];

    for (const source of SOURCES) {
      const schema = schemas[source];
      if (!schema) continue;

      const result = await schema.safeParseAsync(req[source]);

      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.length > 0 ? issue.path.join(".") : "(root)";
          details.push({
            field: source === "body" ? path : `${source}.${path}`,
            issue: issue.message
          });
        }
        continue;
      }

      // body is a plain property; query/params are getters in Express 5
      Object.defineProperty(req, source, {
        value: result.data,
        writable: true,
        configurable: true,
        enumerable: true
      });
    }

    if (details.length > 0) {
      next(new AppError("VALIDATION_ERROR", "Validation failed", details));
      return;
    }

    next();
  };
}
