// Test harness safety: every test run targets a *_test database.
// This preload runs before any test file imports app code, so the
// config singleton (parsed from Bun.env at import time) only ever
// sees the test database coordinates.
const baseName = (process.env.DB_NAME ?? "kos_rindang_db").replace(/_test$/, "");
const testDbName = `${baseName}_test`;

const user = encodeURIComponent(process.env.DB_USER ?? "");
const password = encodeURIComponent(process.env.DB_PASSWORD ?? "");
const host = process.env.DB_HOST ?? "127.0.0.1";
const port = process.env.DB_PORT ?? "5432";

const overrides: Record<string, string> = {
  NODE_ENV: "test",
  DB_NAME: testDbName,
  DB_URL: `postgres://${user}:${password}@${host}:${port}/${testDbName}`
};

for (const [key, value] of Object.entries(overrides)) {
  process.env[key] = value;
  (Bun.env as Record<string, string | undefined>)[key] = value;
}

if (!process.env.DB_NAME?.endsWith("_test")) {
  throw new Error(`Refusing to run tests against non-test database: ${process.env.DB_NAME}`);
}
