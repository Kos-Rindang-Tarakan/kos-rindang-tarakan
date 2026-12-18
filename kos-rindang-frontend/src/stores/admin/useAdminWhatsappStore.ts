import { create } from 'zustand'
import {
  ensureWhatsAppSession,
  getWhatsAppQr,
  getWhatsAppSession,
  setMockWhatsAppStatus,
} from '../../services/admin/adminWhatsappService.ts'
import type {
  WhatsAppQrData,
  WhatsAppSessionData,
  WhatsAppSessionStatus,
} from '../../types/admin.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'

export function formatWhatsappErrorMessage(error: unknown): string {
  return formatUserFriendlyApiError(error, {
    fallbackMessage:
      'Terjadi kendala saat menghubungi layanan WhatsApp Admin. Silakan coba lagi.',
    codeMessages: {
      SERVICE_UNAVAILABLE:
        'Layanan WhatsApp sedang bermasalah atau belum aktif. Silakan coba lagi beberapa saat.',
      UNAUTHENTICATED:
        'Anda tidak memiliki izin akses untuk mengelola koneksi WhatsApp Admin.',
      FORBIDDEN:
        'Anda tidak memiliki izin akses untuk mengelola koneksi WhatsApp Admin.',
    },
    statusMessages: {
      401: 'Anda tidak memiliki izin akses untuk mengelola koneksi WhatsApp Admin.',
      403: 'Anda tidak memiliki izin akses untuk mengelola koneksi WhatsApp Admin.',
      503: 'Layanan WhatsApp sedang bermasalah atau belum aktif. Silakan coba lagi beberapa saat.',
    },
  })
}

let activeSessionRequestId = 0
let activeQrRequestId = 0

interface AdminWhatsappState {
  session: WhatsAppSessionData | null
  qrData: WhatsAppQrData | null
  isLoadingSession: boolean
  isPreparingSession: boolean
  isLoadingQr: boolean
  errorMessage: string | null
  fetchSession: () => Promise<WhatsAppSessionData | null>
  prepareSession: () => Promise<WhatsAppSessionData | null>
  fetchQr: (options?: { silent?: boolean }) => Promise<WhatsAppQrData | null>
  simulateMockStatus: (status: WhatsAppSessionStatus) => Promise<void>
  clearError: () => void
}

export const useAdminWhatsappStore = create<AdminWhatsappState>((set, get) => ({
  session: null,
  qrData: null,
  isLoadingSession: false,
  isPreparingSession: false,
  isLoadingQr: false,
  errorMessage: null,

  clearError: () => set({ errorMessage: null }),

  fetchSession: async () => {
    const requestId = ++activeSessionRequestId
    set({ isLoadingSession: true, errorMessage: null })

    try {
      const session = await getWhatsAppSession()
      if (activeSessionRequestId !== requestId) return null

      set((state) => ({
        session,
        qrData:
          session.status === 'WORKING'
            ? { status: 'WORKING', qr: null }
            : state.qrData,
        isLoadingSession: false,
      }))
      return session
    } catch (error) {
      if (activeSessionRequestId !== requestId) return null
      set({
        isLoadingSession: false,
        errorMessage: formatWhatsappErrorMessage(error),
      })
      return null
    }
  },

  prepareSession: async () => {
    const requestId = ++activeSessionRequestId
    set({ isPreparingSession: true, errorMessage: null })

    try {
      const session = await ensureWhatsAppSession()
      if (activeSessionRequestId !== requestId) return null

      set({
        session,
        qrData: session.status === 'WORKING' ? { status: 'WORKING', qr: null } : null,
        isPreparingSession: false,
      })
      return session
    } catch (error) {
      if (activeSessionRequestId !== requestId) return null
      set({
        isPreparingSession: false,
        errorMessage: formatWhatsappErrorMessage(error),
      })
      return null
    }
  },

  fetchQr: async (options) => {
    const requestId = ++activeQrRequestId
    if (!options?.silent) {
      set({ isLoadingQr: true, errorMessage: null })
    }

    try {
      const qrData = await getWhatsAppQr()
      if (activeQrRequestId !== requestId) return null

      set((state) => ({
        qrData,
        session: state.session
          ? { ...state.session, status: qrData.status }
          : { name: 'admin-kos-rindang-session', status: qrData.status },
        isLoadingQr: false,
        errorMessage: null,
      }))
      return qrData
    } catch (error) {
      if (activeQrRequestId !== requestId) return null
      set({
        isLoadingQr: false,
        errorMessage: formatWhatsappErrorMessage(error),
      })
      return null
    }
  },

  simulateMockStatus: async (status) => {
    const next = await setMockWhatsAppStatus(status)
    set({
      session: next,
      qrData: status === 'WORKING' ? { status: 'WORKING', qr: null } : null,
      errorMessage: null,
    })
    if (status !== 'WORKING') {
      await get().fetchQr()
    }
  },
}))
