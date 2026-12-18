import { create } from 'zustand'
import {
  getAdminKpi,
  getOccupancyForecast,
} from '../../services/admin/adminAnalyticsService.ts'
import {
  backfillAdminReviewSentiment,
  getAdminReviews,
} from '../../services/admin/adminReviewService.ts'
import {
  getAdminTickets,
  resolveAdminTicket,
} from '../../services/admin/adminTicketService.ts'
import type {
  AdminKpiData,
  AdminReviewAnalyticsData,
  AdminTicket,
  BackfillSentimentResult,
  OccupancyForecastData,
} from '../../types/admin.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'

let pendingKpiFetch: Promise<AdminKpiData> | null = null
let pendingTicketsFetch: Promise<AdminTicket[]> | null = null
const pendingForecastFetches = new Map<number, Promise<OccupancyForecastData>>()
let pendingReviewsFetch: Promise<AdminReviewAnalyticsData> | null = null
let pendingBackfillFetch: Promise<BackfillSentimentResult> | null = null

export function formatOperationsErrorMessage(
  error: unknown,
  unavailableMessage: string,
  fallbackMessage: string,
): string {
  return formatUserFriendlyApiError(error, {
    fallbackMessage,
    codeMessages: {
      RESOURCE_NOT_FOUND: unavailableMessage,
      DS_SERVICE_UNAVAILABLE:
        'Layanan analisis pintar saat ini belum dapat dihubungi. Silakan coba lagi nanti.',
      SERVICE_UNAVAILABLE:
        'Layanan analisis saat ini belum siap atau sedang tidak tersedia. Silakan coba lagi nanti.',
    },
    statusMessages: {
      404: unavailableMessage,
      401: 'Anda tidak memiliki izin akses untuk memuat data ini.',
      403: 'Anda tidak memiliki izin akses untuk memuat data ini.',
      502: 'Layanan analisis pintar saat ini belum dapat dihubungi. Silakan coba lagi nanti.',
      503: 'Layanan analisis saat ini belum siap atau sedang tidak tersedia. Silakan coba lagi nanti.',
    },
  })
}

interface FetchOptions {
  force?: boolean
}

interface AdminOperationsState {
  kpi: AdminKpiData | null
  forecast: OccupancyForecastData | null
  forecastMonthsAhead: number
  tickets: AdminTicket[]
  reviewsData: AdminReviewAnalyticsData | null
  isLoadingKpi: boolean
  isLoadingForecast: boolean
  isLoadingTickets: boolean
  isLoadingReviews: boolean
  isBackfillingReviews: boolean
  resolvingTicketId: string | null
  kpiError: string | null
  forecastError: string | null
  ticketsError: string | null
  reviewsError: string | null
  fetchKpi: (options?: FetchOptions) => Promise<void>
  fetchForecast: (monthsAhead?: number, options?: FetchOptions) => Promise<void>
  fetchTickets: (options?: FetchOptions) => Promise<void>
  resolveTicket: (ticketId: string) => Promise<void>
  fetchReviews: (options?: FetchOptions) => Promise<void>
  backfillReviewsSentiment: () => Promise<BackfillSentimentResult>
}

export const useAdminOperationsStore = create<AdminOperationsState>(
  (set, get) => ({
    kpi: null,
    forecast: null,
    forecastMonthsAhead: 3,
    tickets: [],
    reviewsData: null,
    isLoadingKpi: false,
    isLoadingForecast: false,
    isLoadingTickets: false,
    isLoadingReviews: false,
    isBackfillingReviews: false,
    resolvingTicketId: null,
    kpiError: null,
    forecastError: null,
    ticketsError: null,
    reviewsError: null,

    fetchKpi: async (options) => {
      const request =
        !options?.force && pendingKpiFetch ? pendingKpiFetch : getAdminKpi()
      pendingKpiFetch = request
      set({ isLoadingKpi: true, kpiError: null })
      try {
        const kpi = await request
        if (pendingKpiFetch !== request) return
        set({ kpi, isLoadingKpi: false })
      } catch (error) {
        if (pendingKpiFetch !== request) return
        set({
          isLoadingKpi: false,
          kpiError: formatOperationsErrorMessage(
            error,
            'Data ringkasan kondisi kos belum tersedia saat ini.',
            'Gagal memuat ringkasan kondisi kos.',
          ),
        })
      } finally {
        if (pendingKpiFetch === request) {
          pendingKpiFetch = null
        }
      }
    },

    fetchForecast: async (
      monthsAhead = get().forecastMonthsAhead,
      options,
    ) => {
      const existing = !options?.force
        ? pendingForecastFetches.get(monthsAhead)
        : undefined
      const request = existing ?? getOccupancyForecast(monthsAhead)
      pendingForecastFetches.set(monthsAhead, request)
      set({
        isLoadingForecast: true,
        forecastMonthsAhead: monthsAhead,
        forecastError: null,
      })
      try {
        const forecast = await request
        if (pendingForecastFetches.get(monthsAhead) !== request) return
        if (get().forecastMonthsAhead !== monthsAhead) return
        set({ forecast, isLoadingForecast: false })
      } catch (error) {
        if (pendingForecastFetches.get(monthsAhead) !== request) return
        if (get().forecastMonthsAhead !== monthsAhead) return
        set({
          isLoadingForecast: false,
          forecastError: formatOperationsErrorMessage(
            error,
            'Perkiraan keterisian kamar belum tersedia saat ini.',
            'Layanan perkiraan keterisian kamar sedang tidak tersedia.',
          ),
        })
      } finally {
        if (pendingForecastFetches.get(monthsAhead) === request) {
          pendingForecastFetches.delete(monthsAhead)
        }
      }
    },

    fetchTickets: async (options) => {
      const request =
        !options?.force && pendingTicketsFetch
          ? pendingTicketsFetch
          : getAdminTickets()
      pendingTicketsFetch = request
      set({ isLoadingTickets: true, ticketsError: null })
      try {
        const tickets = await request
        if (pendingTicketsFetch !== request) return
        set({ tickets, isLoadingTickets: false })
      } catch (error) {
        if (pendingTicketsFetch !== request) return
        set({
          isLoadingTickets: false,
          ticketsError: formatOperationsErrorMessage(
            error,
            'Daftar keluhan penghuni belum tersedia saat ini.',
            'Gagal memuat daftar keluhan penghuni.',
          ),
        })
      } finally {
        if (pendingTicketsFetch === request) {
          pendingTicketsFetch = null
        }
      }
    },

    resolveTicket: async (ticketId) => {
      set({ resolvingTicketId: ticketId })
      try {
        await resolveAdminTicket(ticketId)
        await Promise.all([
          get().fetchTickets({ force: true }),
          get().fetchKpi({ force: true }),
        ])
      } finally {
        set({ resolvingTicketId: null })
      }
    },

    fetchReviews: async (options) => {
      const request =
        !options?.force && pendingReviewsFetch
          ? pendingReviewsFetch
          : getAdminReviews()
      pendingReviewsFetch = request
      set({ isLoadingReviews: true, reviewsError: null })
      try {
        const reviewsData = await request
        if (pendingReviewsFetch !== request) return
        set({ reviewsData, isLoadingReviews: false })
      } catch (error) {
        if (pendingReviewsFetch !== request) return
        set({
          isLoadingReviews: false,
          reviewsError: formatOperationsErrorMessage(
            error,
            'Daftar ulasan penghuni belum tersedia saat ini.',
            'Gagal memuat daftar ulasan dan analisis sentimen.',
          ),
        })
      } finally {
        if (pendingReviewsFetch === request) {
          pendingReviewsFetch = null
        }
      }
    },

    backfillReviewsSentiment: async () => {
      if (pendingBackfillFetch) {
        return pendingBackfillFetch
      }

      set({ isBackfillingReviews: true })
      const request = (async () => {
        try {
          const result = await backfillAdminReviewSentiment()
          if (result.updated > 0) {
            await Promise.all([
              get().fetchReviews({ force: true }),
              get().fetchKpi({ force: true }),
            ])
          }
          return result
        } finally {
          set({ isBackfillingReviews: false })
          pendingBackfillFetch = null
        }
      })()

      pendingBackfillFetch = request
      return request
    },
  }),
)
