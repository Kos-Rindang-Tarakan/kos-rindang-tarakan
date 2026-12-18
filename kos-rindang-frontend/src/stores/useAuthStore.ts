import { create } from 'zustand'
import { getSession, login, logout } from '../services/authService.ts'
import type { AuthSession, AuthUser, LoginPayload } from '../types/auth.ts'
import { formatUserFriendlyApiError } from '../utils/apiErrorMessages.ts'

function formatAuthErrorMessage(error: unknown): string {
  return formatUserFriendlyApiError(error, {
    fallbackMessage: 'Gagal masuk ke sistem. Silakan coba lagi.',
    codeMessages: {
      INVALID_EMAIL_OR_PASSWORD:
        'Email atau password salah. Periksa kembali akun Anda.',
    },
    statusMessages: {
      401: 'Email atau password salah. Periksa kembali akun Anda.',
      429: 'Terlalu banyak percobaan masuk. Silakan tunggu sebentar lalu coba lagi.',
    },
  })
}

interface AuthState {
  user: AuthUser | null
  session: AuthSession | null
  isAuthenticated: boolean
  isCheckingSession: boolean
  hasCheckedSession: boolean
  isSubmitting: boolean
  errorMessage: string | null
  checkSession: () => Promise<AuthUser | null>
  submitLogin: (payload: LoginPayload) => Promise<AuthUser>
  submitLogout: () => Promise<void>
  clearError: () => void
}

let pendingSessionCheck: Promise<AuthUser | null> | null = null
let sessionEpoch = 0

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  isAuthenticated: false,
  isCheckingSession: false,
  hasCheckedSession: false,
  isSubmitting: false,
  errorMessage: null,

  checkSession: async () => {
    if (pendingSessionCheck) {
      return pendingSessionCheck
    }

    const requestEpoch = sessionEpoch
    set({ isCheckingSession: true })

    pendingSessionCheck = (async () => {
      try {
        const data = await getSession()
        if (requestEpoch !== sessionEpoch) {
          return get().user
        }

        if (!data?.user) {
          set({
            user: null,
            session: null,
            isAuthenticated: false,
            isCheckingSession: false,
            hasCheckedSession: true,
          })
          return null
        }

        set({
          user: data.user,
          session: data.session,
          isAuthenticated: true,
          isCheckingSession: false,
          hasCheckedSession: true,
        })
        return data.user
      } catch {
        if (requestEpoch !== sessionEpoch) {
          return get().user
        }

        set({
          user: null,
          session: null,
          isAuthenticated: false,
          isCheckingSession: false,
          hasCheckedSession: true,
        })
        return null
      } finally {
        pendingSessionCheck = null
      }
    })()

    return pendingSessionCheck
  },

  submitLogin: async (payload) => {
    sessionEpoch += 1
    set({ isSubmitting: true, errorMessage: null })
    try {
      const signInResult = await login(payload)
      set({
        user: signInResult.user,
        session: null,
        isAuthenticated: true,
        isCheckingSession: false,
        hasCheckedSession: true,
        isSubmitting: false,
        errorMessage: null,
      })
      return signInResult.user
    } catch (error) {
      set({ isSubmitting: false, errorMessage: formatAuthErrorMessage(error) })
      throw error
    }
  },

  submitLogout: async () => {
    sessionEpoch += 1
    set({ isSubmitting: true })
    try {
      await logout()
    } finally {
      set({
        user: null,
        session: null,
        isAuthenticated: false,
        isCheckingSession: false,
        hasCheckedSession: true,
        isSubmitting: false,
        errorMessage: null,
      })
    }
  },

  clearError: () => set({ errorMessage: null }),
}))
