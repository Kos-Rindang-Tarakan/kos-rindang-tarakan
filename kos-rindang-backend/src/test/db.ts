import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

import config from "@/config";
import { db, pool } from "@/db";

// Creates the *_test database (if missing) and applies all migrations.
// Safe to call from every suite's beforeAll: CREATE DATABASE is guarded
// by an existence check and migrate() is idempotent.
export async function createTestDatabase(): Promise<void> {
  const testDbName = config.db.name;

  if (!/^[a-z0-9_]+$/.test(testDbName) || !testDbName.endsWith("_test")) {
    throw new Error(`Refusing to run tests against non-test database: ${testDbName}`);
  }

  const adminUrl =
    `postgres://${encodeURIComponent(config.db.user)}:` +
    `${encodeURIComponent(config.db.password)}@${config.db.host}:${config.db.port}/postgres`;
  const admin = new Pool({ connectionString: adminUrl });

  try {
    const { rows } = await admin.query("select 1 from pg_database where datname = $1", [testDbName]);
    if (rows.length === 0) {
      await admin.query(`create database "${testDbName}"`);
    }
  } finally {
    await admin.end();
  }

  await migrate(db, { migrationsFolder: "./drizzle" });
}

export async function truncateAll(): Promise<void> {
  await pool.query(
    `truncate table chat_messages, chat_sessions, tickets, reviews, booking_addons, bookings,
     room_units, rooms, addons, "user", session, account, verification cascade`
  );
}
