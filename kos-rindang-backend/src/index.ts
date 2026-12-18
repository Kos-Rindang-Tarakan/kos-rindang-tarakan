import { type AddressInfo } from "net";

import app from "@/app";
import config from "@/config";
import { pool } from "@/db";
import { logger } from "@/lib/logger";

const server = app.listen(config.port, config.isProd ? "0.0.0.0" : "127.0.0.1", (err) => {
  if (err) {
    logger.error("Can't start server, something went wrong", err);
    process.exit(1);
  }

  if (server.listening) {
    const addr = server.address() as AddressInfo;
    logger.info(`Server is running at http://${addr.address}:${addr.port} (${config.nodeEnv})`);
  }
});

const shutdown = (signal: NodeJS.Signals): void => {
  logger.info(`${signal} is received, stopping server...`);

  server.close(async (err) => {
    if (err) {
      logger.error("Failed to close the server", err);
      process.exit(1);
    }

    await pool.end(); // Close the database connection pool
    logger.info("Server closed gracefully");
    process.exit(0);
  });

  setTimeout(() => {
    logger.error("Server shutdown timed out, forcing exit");
    process.exit(1);
  }, 10_000).unref();
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", reason);
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", error);
  process.exit(1);
});
