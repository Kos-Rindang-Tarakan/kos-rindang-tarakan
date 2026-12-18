import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import config from "@/config";
import { relations } from "@/db/relations";
import { logger } from "@/lib/logger";

export const pool = new Pool({ connectionString: config.db.url });

pool.on("error", (err) => {
  logger.error("Unexpected error on idle db client", err);
});

export const db = drizzle({ client: pool, relations });

export type Database = typeof db;

/** Anything that can run select/insert/update/delete: the `db` client or a transaction handle. */
export type DatabaseExecutor = Pick<Database, "select" | "insert" | "update" | "delete">;
