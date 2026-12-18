import axios, { AxiosError } from 'axios'
import {
  ApiRequestError,
  type ApiErrorData,
  type ApiResponse,
  type BetterAuthErrorPayload,
} from '../types/api.ts'

export const DEFAULT_API_TIMEOUT_MS = 15000
export const DS_SERVICE_TIMEOUT_MS = 20000
export const AI_CHAT_TIMEOUT_MS = 45000

type UnauthorizedHandler = () => void
type RawErrorResponse = Partial<ApiResponse<ApiErrorData | null>> &
  BetterAuthErrorPayload

let adminUnauthorizedHandler: UnauthorizedHandler | null = null

export function setAdminUnauthorizedHandler(
  handler: UnauthorizedHandler | null,
): void {
  adminUnauthorizedHandler = handler
}

const resolvedBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api/v1'
).replace(/\/+$/, '')

export const axiosClient = axios.create({
  baseURL: resolvedBaseUrl,
  timeout: DEFAULT_API_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<RawErrorResponse>) => {
    const status = error.response?.status ?? 500
    const requestUrl = error.config?.url ?? ''
    const payload = error.response?.data

    const isAdminEndpoint =
      /^\/?admin(\/|\?|$)/.test(requestUrl) ||
      requestUrl.includes('/api/v1/admin')

    if (status === 401 && isAdminEndpoint) {
      adminUnauthorizedHandler?.()
    }

    const message =
      payload?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Permintaan melebihi batas waktu. Silakan coba lagi.'
        : 'Terjadi kesalahan saat menghubungi server.')

    const errorCode = payload?.data?.code ?? payload?.code
    const errorDetails = payload?.data?.details ?? []

    return Promise.reject(
      new ApiRequestError(message, status, errorCode, errorDetails),
    )
  },
)
