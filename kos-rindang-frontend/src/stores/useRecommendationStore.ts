import { create } from 'zustand'
import { getRecommendations } from '../services/recommendationService.ts'
import { ApiRequestError } from '../types/api.ts'
import type {
  RecommendationPayload,
  RecommendationResult,
} from '../types/recommendation.ts'
import { formatUserFriendlyApiError } from '../utils/apiErrorMessages.ts'

export const DEFAULT_RECOMMENDATION_PROFILE: RecommendationPayload = {
  occupation_category: 'Pekerja kantoran',
  gender: 'Perempuan',
  main_reason: 'Lokasi dekat tempat kerja',
  desired_extra_facility: 'WiFi lebih cepat',
  age: 29,
  distance_to_work_km: 2,
}

export function formatRecommendationErrorMessage(error: unknown): string {
  if (
    error instanceof ApiRequestError &&
    (error.status === 404 ||
      error.status === 502 ||
      error.code === 'DS_SERVICE_UNAVAILABLE')
  ) {
    return 'Layanan rekomendasi kamar belum tersedia saat ini. Anda tetap dapat meninjau katalog kamar atau menggunakan kalkulator estimasi biaya.'
  }

  return formatUserFriendlyApiError(error, {
    fallbackMessage: 'Layanan rekomendasi kamar sedang tidak tersedia.',
  })
}

interface RecommendationState {
  lastSubmittedProfile: RecommendationPayload
  recommendation: RecommendationResult | null
  recError: string | null
  isLoadingRec: boolean
  fetchRecommendation: (profile?: RecommendationPayload) => Promise<void>
}

let activeRecRequestId = 0

export const useRecommendationStore = create<RecommendationState>(
  (set, get) => ({
    lastSubmittedProfile: DEFAULT_RECOMMENDATION_PROFILE,
    recommendation: null,
    recError: null,
    isLoadingRec: false,

    fetchRecommendation: async (profile) => {
      const targetProfile = profile ?? get().lastSubmittedProfile
      const requestId = ++activeRecRequestId
      set({
        lastSubmittedProfile: targetProfile,
        isLoadingRec: true,
        recError: null,
      })

      try {
        const result = await getRecommendations(targetProfile)
        if (activeRecRequestId !== requestId) return
        set({ recommendation: result, recError: null })
      } catch (error) {
        if (activeRecRequestId !== requestId) return
        set({
          recommendation: null,
          recError: formatRecommendationErrorMessage(error),
        })
      } finally {
        if (activeRecRequestId === requestId) {
          set({ isLoadingRec: false })
        }
      }
    },
  }),
)
