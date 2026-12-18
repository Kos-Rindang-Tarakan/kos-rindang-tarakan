import { create } from 'zustand'
import { trackBooking } from '../services/bookingService.ts'
import { submitReview } from '../services/reviewService.ts'
import type { BookingTrackingData } from '../types/booking.ts'
import type { CreateReviewPayload } from '../types/review.ts'
import { formatUserFriendlyApiError } from '../utils/apiErrorMessages.ts'

export function formatTrackingErrorMessage(error: unknown): string {
  return formatUserFriendlyApiError(error, {
    fallbackMessage: 'Gagal melacak kode booking. Silakan coba lagi.',
    codeMessages: {
      BOOKING_NOT_FOUND:
        'Kode pemesanan tidak ditemukan. Periksa kembali kode Anda.',
    },
    statusMessages: {
      404: 'Kode pemesanan tidak ditemukan. Periksa kembali kode Anda.',
    },
  })
}

export function formatReviewErrorMessage(error: unknown): string {
  return formatUserFriendlyApiError(error, {
    fallbackMessage: 'Gagal mengirim ulasan. Silakan coba lagi.',
    codeMessages: {
      REVIEW_NOT_ELIGIBLE:
        'Ulasan hanya dapat diisi setelah masa sewa selesai.',
      BOOKING_NOT_FOUND: 'Kode pemesanan tidak ditemukan.',
      REVIEW_ALREADY_SUBMITTED:
        'Ulasan untuk kode ini sudah pernah dikirimkan.',
    },
  })
}

interface TrackingState {
  trackedBooking: BookingTrackingData | null
  isLoadingTracking: boolean
  trackingError: string | null
  submittedReviewMessages: Record<string, string>
  isSubmittingReview: boolean
  reviewError: string | null
  fetchTrackedBooking: (code: string) => Promise<void>
  clearReviewError: () => void
  submitPostStayReview: (payload: CreateReviewPayload) => Promise<string>
}

let activeTrackRequestId = 0

export const useTrackingStore = create<TrackingState>((set) => ({
  trackedBooking: null,
  isLoadingTracking: false,
  trackingError: null,
  submittedReviewMessages: {},
  isSubmittingReview: false,
  reviewError: null,

  fetchTrackedBooking: async (code) => {
    const cleanCode = code.trim().toUpperCase()
    if (!cleanCode) return

    const requestId = ++activeTrackRequestId
    set({ isLoadingTracking: true, trackingError: null })

    try {
      const result = await trackBooking(cleanCode)
      if (activeTrackRequestId !== requestId) return
      set({
        trackedBooking: result,
        trackingError: null,
        isLoadingTracking: false,
      })
    } catch (error) {
      if (activeTrackRequestId !== requestId) return
      set({
        trackedBooking: null,
        trackingError: formatTrackingErrorMessage(error),
        isLoadingTracking: false,
      })
    }
  },

  clearReviewError: () => set({ reviewError: null }),

  submitPostStayReview: async (payload) => {
    const cleanCode = payload.booking_code.trim().toUpperCase()
    set({ isSubmittingReview: true, reviewError: null })

    try {
      const message = await submitReview({
        ...payload,
        booking_code: cleanCode,
      })
      set((state) => ({
        isSubmittingReview: false,
        submittedReviewMessages: {
          ...state.submittedReviewMessages,
          [cleanCode]: message,
        },
        trackedBooking:
          state.trackedBooking &&
          state.trackedBooking.booking_code === cleanCode
            ? { ...state.trackedBooking, can_submit_review: false }
            : state.trackedBooking,
      }))
      return message
    } catch (error) {
      const formattedMessage = formatReviewErrorMessage(error)
      set({ isSubmittingReview: false, reviewError: formattedMessage })
      throw new Error(formattedMessage)
    }
  },
}))
