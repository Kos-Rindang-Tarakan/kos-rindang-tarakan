import { axiosClient } from '../../api/axiosClient.ts'
import type {
  AdminReviewAnalyticsData,
  BackfillSentimentResult,
} from '../../types/admin.ts'
import type { ApiResponse } from '../../types/api.ts'
import {
  USE_MOCK,
  inferMockReviewSentiment,
  readMockAdminReviews,
  simulateLatency,
  writeMockAdminReviews,
} from '../mockHelper.ts'

export const BACKFILL_SENTIMENT_TIMEOUT_MS = 60000

export async function getAdminReviews(): Promise<AdminReviewAnalyticsData> {
  if (USE_MOCK) {
    await simulateLatency(200)
    const items = readMockAdminReviews()
    const totalReviews = items.length
    const positiveCount = items.filter((item) => item.sentiment === 'POSITIF').length
    const negativeCount = items.filter((item) => item.sentiment === 'NEGATIF').length
    const positivePercentage =
      totalReviews > 0 ? Number(((positiveCount / totalReviews) * 100).toFixed(1)) : 0

    return {
      summary: {
        total_reviews: totalReviews,
        positive_count: positiveCount,
        negative_count: negativeCount,
        positive_percentage: positivePercentage,
      },
      items,
    }
  }

  const response = await axiosClient.get<ApiResponse<AdminReviewAnalyticsData>>(
    '/admin/reviews',
  )
  return response.data.data
}

export async function backfillAdminReviewSentiment(): Promise<BackfillSentimentResult> {
  if (USE_MOCK) {
    await simulateLatency(320)
    const items = readMockAdminReviews()
    let processed = 0
    let updated = 0

    const nextItems = items.map((item) => {
      if (item.sentiment !== null) return item
      processed += 1
      const text = item.comment.trim()
      if (text.length < 3 || text.length > 1500 || !/[a-zA-Z0-9]/.test(text)) {
        return item
      }
      updated += 1
      const { sentiment, confidence } = inferMockReviewSentiment(
        item.rating,
        text,
      )
      return {
        ...item,
        sentiment,
        confidence_score: confidence,
      }
    })

    if (updated > 0) {
      writeMockAdminReviews(nextItems)
    }

    return {
      processed,
      updated,
      failed: processed - updated,
    }
  }

  const response = await axiosClient.post<ApiResponse<BackfillSentimentResult>>(
    '/admin/reviews/backfill-sentiment',
    undefined,
    {
      timeout: BACKFILL_SENTIMENT_TIMEOUT_MS,
    },
  )
  return response.data.data
}
