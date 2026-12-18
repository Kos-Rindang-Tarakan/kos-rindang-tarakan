import { axiosClient } from '../../api/axiosClient.ts'
import type {
  WhatsAppQrData,
  WhatsAppSessionData,
  WhatsAppSessionStatus,
} from '../../types/admin.ts'
import type { ApiResponse } from '../../types/api.ts'
import {
  USE_MOCK,
  readMockWhatsappSession,
  simulateLatency,
  writeMockWhatsappSession,
} from '../mockHelper.ts'

function buildMockQrDataUrl(seed: number): string {
  const cells: string[] = []
  const size = 21
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const inTopLeft = row < 7 && col < 7
      const inTopRight = row < 7 && col >= size - 7
      const inBottomLeft = row >= size - 7 && col < 7
      if (inTopLeft || inTopRight || inBottomLeft) continue

      const bit = ((row * 31 + col * 17 + seed) % 5) < 2
      if (bit) {
        cells.push(
          `<rect x="${(col + 2) * 8}" y="${(row + 2) * 8}" width="8" height="8" fill="#093022"/>`,
        )
      }
    }
  }

  const finder = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="56" height="56" fill="#093022"/>` +
    `<rect x="${x + 8}" y="${y + 8}" width="40" height="40" fill="#ffffff"/>` +
    `<rect x="${x + 16}" y="${y + 16}" width="24" height="24" fill="#093022"/>`

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">` +
    `<rect width="200" height="200" fill="#ffffff"/>` +
    finder(16, 16) +
    finder(128, 16) +
    finder(16, 128) +
    cells.join('') +
    `</svg>`

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export async function getWhatsAppSession(): Promise<WhatsAppSessionData> {
  if (USE_MOCK) {
    await simulateLatency(160)
    return readMockWhatsappSession()
  }

  const response = await axiosClient.get<ApiResponse<WhatsAppSessionData>>(
    '/admin/whatsapp/session',
  )
  return response.data.data
}

export async function ensureWhatsAppSession(): Promise<WhatsAppSessionData> {
  if (USE_MOCK) {
    await simulateLatency(240)
    const current = readMockWhatsappSession()
    const nextStatus: WhatsAppSessionStatus =
      current.status === 'WORKING' ? 'WORKING' : 'SCAN_QR_CODE'
    const nextSession: WhatsAppSessionData = {
      name: current.name,
      status: nextStatus,
    }
    writeMockWhatsappSession(nextSession)
    return nextSession
  }

  const response = await axiosClient.post<ApiResponse<WhatsAppSessionData>>(
    '/admin/whatsapp/session',
  )
  return response.data.data
}

export async function getWhatsAppQr(): Promise<WhatsAppQrData> {
  if (USE_MOCK) {
    await simulateLatency(200)
    let session = readMockWhatsappSession()
    if (
      session.status === 'NOT_CREATED' ||
      session.status === 'STOPPED' ||
      session.status === 'FAILED'
    ) {
      session = { name: session.name, status: 'SCAN_QR_CODE' }
      writeMockWhatsappSession(session)
    }

    if (session.status === 'WORKING') {
      return { status: 'WORKING', qr: null }
    }

    return {
      status: session.status,
      qr: buildMockQrDataUrl(Math.floor(Date.now() / 15000)),
    }
  }

  const response = await axiosClient.get<ApiResponse<WhatsAppQrData>>(
    '/admin/whatsapp/qr',
  )
  return response.data.data
}

export async function setMockWhatsAppStatus(
  status: WhatsAppSessionStatus,
): Promise<WhatsAppSessionData> {
  const current = readMockWhatsappSession()
  const next: WhatsAppSessionData = { name: current.name, status }
  writeMockWhatsappSession(next)
  return next
}
