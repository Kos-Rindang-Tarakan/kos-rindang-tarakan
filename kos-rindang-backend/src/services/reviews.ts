import config from "@/config";
import { db } from "@/db";
import { createAiClient } from "@/lib/aiClient";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import * as bookingsRepository from "@/repositories/bookings";
import * as reviewsRepository from "@/repositories/reviews";
import * as roomsRepository from "@/repositories/rooms";
import type { CreateReviewInput } from "@/schemas/reviews";

const SENTIMENT_ROOM_TYPES = new Set(["Ekonomi", "Deluxe", "Exclusive"]);

const SENTIMENT_LABEL_MAP: Record<string, "POSITIF" | "NEGATIF"> = {
  Positif: "POSITIF",
  Negatif: "NEGATIF"
};

export interface EnrichReviewSentimentInput {
  reviewId: string;
  comment: string;
  bookingCode: string;
  roomTypeName: string;
}

// Best-effort enrichment: returns whether the row was updated and never
// throws — a missing sentiment is backfillable, a failed submission is not.
export async function enrichReviewSentiment(input: EnrichReviewSentimentInput): Promise<boolean> {
  const text = input.comment.trim();

  // Mirror the AI service's own validator so hopeless texts skip the call.
  if (text.length < 3 || text.length > 1500 || !/[a-zA-Z0-9]/.test(text)) {
    return false;
  }

  try {
    const ai = await createAiClient(config.ai.baseUrl).sentiment({
      review_text: text,
      booking_id: input.bookingCode,
      booking_status: "Completed",
      // Their room_type is a closed literal; custom admin-created types
      // omit the field instead of guaranteeing a 422.
      ...(SENTIMENT_ROOM_TYPES.has(input.roomTypeName) ? { room_type: input.roomTypeName } : {})
    });

    const sentiment = SENTIMENT_LABEL_MAP[ai.sentiment];
    if (!sentiment) return false;

    await reviewsRepository.updateReviewSentiment(input.reviewId, {
      sentiment,
      confidenceScore: ai.confidence
    });

    return true;
  } catch (error) {
    logger.error(`Sentiment enrichment failed for review ${input.reviewId}`, error);
    return false;
  }
}

export async function submitReview(input: CreateReviewInput): Promise<null> {
  const created = await db.transaction(async (tx) => {
    const booking = await bookingsRepository.findBookingByCodeForUpdate(tx, input.booking_code);

    if (!booking) {
      throw new AppError("BOOKING_NOT_FOUND", "Kode pemesanan tidak ditemukan");
    }

    if (booking.status !== "COMPLETED") {
      throw new AppError("REVIEW_NOT_ELIGIBLE", "Ulasan hanya dapat diisi setelah masa sewa selesai.");
    }

    const existing = await reviewsRepository.findReviewByBookingId(tx, booking.id);

    if (existing) {
      throw new AppError("REVIEW_ALREADY_SUBMITTED", "Ulasan untuk kode ini sudah pernah dikirimkan.");
    }

    const review = await reviewsRepository.insertReview(tx, {
      bookingId: booking.id,
      rating: input.rating,
      comment: input.comment
    });

    return { reviewId: review.id, roomId: booking.roomId };
  });

  const room = await roomsRepository.findRoomById(created.roomId);

  await enrichReviewSentiment({
    reviewId: created.reviewId,
    comment: input.comment,
    bookingCode: input.booking_code,
    roomTypeName: room?.name ?? ""
  });

  return null;
}
