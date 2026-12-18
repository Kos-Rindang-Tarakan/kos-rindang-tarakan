import { AI_CHAT_TIMEOUT_MS, axiosClient } from '../api/axiosClient.ts'
import { ApiRequestError, type ApiResponse } from '../types/api.ts'
import type { CreateReviewPayload } from '../types/review.ts'
import {
  USE_MOCK,
  inferMockReviewSentiment,
  readMockAdminBookings,
  readMockAdminReviews,
  readMockReviewedCodes,
  simulateLatency,
  writeMockAdminReviews,
  writeMockReviewedCodes,
} from './mockHelper.ts'

export async function submitReview(payload: CreateReviewPayload): Promise<string> {
  const cleanPayload: CreateReviewPayload = {
    booking_code: payload.booking_code.trim().toUpperCase(),
    rating: payload.rating,
    comment: payload.comment.trim(),
  }

  if (USE_MOCK) {
    await simulateLatency(280)

    if (cleanPayload.rating < 1 || cleanPayload.rating > 5) {
      throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', [
        { field: 'rating', issue: 'Rating wajib antara 1 hingga 5' },
      ])
    }

    if (cleanPayload.comment.length < 1) {
      throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', [
        { field: 'comment', issue: 'Ulasan wajib diisi' },
      ])
    }

    const booking = readMockAdminBookings().find(
      (item) => item.booking_code.toUpperCase() === cleanPayload.booking_code,
    )

    if (!booking) {
      throw new ApiRequestError(
        'Kode booking tidak ditemukan',
        404,
        'BOOKING_NOT_FOUND',
      )
    }

    if (booking.status !== 'COMPLETED') {
      throw new ApiRequestError(
        'Ulasan hanya dapat diisi setelah masa sewa selesai.',
        403,
        'REVIEW_NOT_ELIGIBLE',
      )
    }

    const reviewedCodes = readMockReviewedCodes()
    if (reviewedCodes.includes(booking.booking_code)) {
      throw new ApiRequestError(
        'Ulasan untuk kode booking ini sudah pernah dikirim.',
        409,
        'REVIEW_ALREADY_SUBMITTED',
      )
    }

    const trimmed = cleanPayload.comment.trim()
    const canEnrich =
      trimmed.length >= 3 && trimmed.length <= 1500 && /[a-zA-Z0-9]/.test(trimmed)
    const enrichment = canEnrich
      ? inferMockReviewSentiment(cleanPayload.rating, cleanPayload.comment)
      : null
    const reviews = readMockAdminReviews()
    reviews.unshift({
      id: `rev_${Date.now().toString().slice(-5)}`,
      booking_code: booking.booking_code,
      room_name: booking.room_name,
      rating: cleanPayload.rating,
      comment: cleanPayload.comment,
      sentiment: enrichment?.sentiment ?? null,
      confidence_score: enrichment?.confidence ?? null,
      created_at: new Date().toISOString(),
    })

    writeMockAdminReviews(reviews)
    writeMockReviewedCodes([...reviewedCodes, booking.booking_code])
    return 'Terima kasih! Ulasan Anda telah tersimpan untuk evaluasi internal pengelola.'
  }

  const response = await axiosClient.post<ApiResponse<null>>(
    '/reviews',
    cleanPayload,
    {
      timeout: AI_CHAT_TIMEOUT_MS,
    },
  )
  return response.data.message
}
