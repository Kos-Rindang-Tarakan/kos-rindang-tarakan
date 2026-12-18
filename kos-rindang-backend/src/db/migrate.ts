import { migrate } from "drizzle-orm/node-postgres/migrator";

import { db, pool } from "@/db";
import { logger } from "@/lib/logger";

try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  logger.info("Database migrations applied");
} catch (error) {
  logger.error("Database migration failed", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
