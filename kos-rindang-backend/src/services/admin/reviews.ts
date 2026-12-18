import * as reviewsRepository from "@/repositories/reviews";
import { enrichReviewSentiment } from "@/services/reviews";

export interface AdminReviewItem {
  id: string;
  booking_code: string;
  room_name: string;
  rating: number;
  comment: string;
  sentiment: string | null;
  confidence_score: number | null;
  created_at: string;
}

export async function listReviews() {
  const [rows, counts] = await Promise.all([
    reviewsRepository.listReviewsWithBookingDetails(),
    reviewsRepository.countSentiments()
  ]);

  const items: AdminReviewItem[] = rows.map(({ review, bookingCode, roomName }) => ({
    id: review.id,
    booking_code: bookingCode,
    room_name: roomName,
    rating: review.rating,
    comment: review.comment,
    sentiment: review.sentiment,
    confidence_score: review.confidenceScore,
    created_at: review.createdAt.toISOString()
  }));

  return {
    summary: {
      total_reviews: counts.total,
      positive_count: counts.positive,
      negative_count: counts.negative,
      positive_percentage: counts.total > 0 ? Math.round((counts.positive / counts.total) * 1000) / 10 : 0
    },
    items
  };
}

export async function backfillReviewSentiment() {
  const missing = await reviewsRepository.listReviewsMissingSentiment();

  let updated = 0;
  for (const { review, bookingCode, roomName } of missing) {
    const ok = await enrichReviewSentiment({
      reviewId: review.id,
      comment: review.comment,
      bookingCode,
      roomTypeName: roomName
    });
    if (ok) updated++;
  }

  return {
    processed: missing.length,
    updated,
    failed: missing.length - updated
  };
}
