import { type CookieOptions } from "express";

import config from "@/config";

export const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: config.isProd,
  sameSite: "lax",
  path: "/"
};
