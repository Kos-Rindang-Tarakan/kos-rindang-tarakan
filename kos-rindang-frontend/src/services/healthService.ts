import { axiosClient } from '../api/axiosClient.ts'
import type { ApiResponse, HealthCheckData } from '../types/api.ts'
import { USE_MOCK, simulateLatency } from './mockHelper.ts'

export async function getHealthStatus(): Promise<HealthCheckData> {
  if (USE_MOCK) {
    await simulateLatency(80)
    return {
      status: 'ok',
      uptime: 0,
      timestamp: new Date().toISOString(),
      database: {
        status: 'up',
        latencyMs: 12,
      },
    }
  }

  const response = await axiosClient.get<ApiResponse<HealthCheckData>>('/health')
  return response.data.data
}

export async function runStartupHealthCheck(): Promise<void> {
  if (USE_MOCK) {
    console.info(
      '[Kos Rindang Health] Mode MOCK aktif (VITE_USE_MOCK=true); pengecekan /health ke backend dilewati.',
    )
    return
  }

  try {
    const health = await getHealthStatus()
    if (health.status === 'ok' && health.database.status === 'up') {
      console.info(
        `[Kos Rindang Health] Backend OK | DB: ${health.database.status} (${health.database.latencyMs}ms) | Uptime: ${Math.round(health.uptime)}s`,
      )
      return
    }

    console.warn(
      '[Kos Rindang Health] Backend merespons namun status aplikasi/database tidak normal:',
      health,
    )
  } catch (error) {
    console.error(
      '[Kos Rindang Health] Gagal menghubungi endpoint /health backend:',
      error,
    )
  }
}
