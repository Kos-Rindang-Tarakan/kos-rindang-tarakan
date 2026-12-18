import { toNodeHandler } from "better-auth/node";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

import config from "@/config";
import { auth } from "@/lib/auth";
import { httpLogStream } from "@/lib/logger";
import globalErrMiddleware from "@/middleware/globalError";
import notFoundMiddleware from "@/middleware/notFound";
import appRoutes from "@/routes";

const app = express();

if (config.isProd) app.set("trust proxy", 1);

app.disable("x-powered-by");
app.use(helmet());

app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400 // 24 hours
  })
);

// Log HTTP requests
app.use(morgan(config.isDev ? "dev" : "combined", { stream: httpLogStream }));

// Better Auth
app.all("/api/v1/auth/{*any}", toNodeHandler(auth));

app.use(
  express.json({
    limit: "100kb",
    verify: (req, _res, buf) => {
      // Webhook HMAC verification needs the exact bytes WAHA signed.
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    }
  })
);
app.use(cookieParser(config.cookieSecret));

// App Routes
app.use("/api/v1", appRoutes);

// 404
app.use(notFoundMiddleware);

// Global error handler
app.use(globalErrMiddleware);

export default app;
