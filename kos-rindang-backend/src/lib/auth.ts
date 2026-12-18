import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth/minimal";

import config from "@/config";
import { db } from "@/db";
import * as authSchema from "@/db/schema/auth";

export const auth = betterAuth({
  secret: config.betterAuth.secret,
  baseURL: config.betterAuth.baseUrl,
  basePath: "/api/v1/auth",

  trustedOrigins: config.corsOrigins,

  database: drizzleAdapter(db, {
    provider: "pg",
    schema: authSchema
  }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false
  },

  disabledPaths: ["/sign-up/email"],

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5, // TTL 5 minutes for cookie cache
      strategy: "jwt"
    }
  },

  advanced: {
    database: {
      joins: true
    }
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "ADMIN",
        input: false
      }
    }
  }
});
