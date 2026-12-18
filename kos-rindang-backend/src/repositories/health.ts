import { pool } from "@/db";
import { logger } from "@/lib/logger";

export interface DatabaseStatus {
  status: "up" | "down";
  latencyMs: number;
  error?: string;
}

export async function pingDatabase(timeoutMs = 3_000): Promise<DatabaseStatus> {
  const started = performance.now();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      pool.query("select 1"),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Database ping timed out after ${timeoutMs}ms`)), timeoutMs);
      })
    ]);

    return { status: "up", latencyMs: Math.round(performance.now() - started) };
  } catch (error) {
    logger.error("Database ping failed", error);
    return {
      status: "down",
      latencyMs: Math.round(performance.now() - started),
      error: error instanceof Error ? error.message : String(error)
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
