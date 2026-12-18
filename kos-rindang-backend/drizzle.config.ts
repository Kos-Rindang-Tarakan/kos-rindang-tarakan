import { defineConfig } from "drizzle-kit";

function requireEnv(name: string): string {
  const value = Bun.env[name];
  if (!value) throw new Error(`${name} environment variable is not set`);
  return value;
}

// Bun expands ${VAR} in .env for `bun run`/`bun <file>`, but drizzle-kit's CLI
// loads .env with plain dotenv (no expansion) under `bunx --bun`, so DB_URL
// arrives as the literal template. Expand it here so every entrypoint works.
const rawUrl = requireEnv("DB_URL");
const dbUrl = rawUrl.includes("${") ? rawUrl.replace(/\$\{(\w+)\}/g, (_, name: string) => requireEnv(name)) : rawUrl;

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema",
  out: "./drizzle",
  dbCredentials: {
    url: dbUrl
  },
  verbose: true
});
