import * as healthRepository from "@/repositories/health";

export interface HealthReport {
  status: "ok" | "degraded";
  uptime: number;
  timestamp: string;
  database: healthRepository.DatabaseStatus;
}

export async function getHealthReport(): Promise<HealthReport> {
  const database = await healthRepository.pingDatabase();

  return {
    status: database.status === "up" ? "ok" : "degraded",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database
  };
}
