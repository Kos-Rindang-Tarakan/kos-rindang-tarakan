import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

import { auth } from "@/lib/auth";
import { AppError } from "@/lib/errors";

type AuthSession = typeof auth.$Infer.Session;
type AuthUser = AuthSession["user"];

export interface AuthenticatedRequest extends Request {
  session?: AuthSession["session"];
  user?: AuthUser;
}

export async function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
      query: { disableCookieCache: true }
    });

    if (!sessionData) {
      next(new AppError("UNAUTHENTICATED", "Authentication required"));
      return;
    }

    if (sessionData.user.role !== "ADMIN") {
      next(new AppError("FORBIDDEN", "Admin access required"));
      return;
    }

    req.session = sessionData.session;
    req.user = sessionData.user;
    next();
  } catch (error) {
    next(error);
  }
}
