import { asc, desc, eq, isNull, sql } from "drizzle-orm";

import { db, type DatabaseExecutor } from "@/db";
import { bookings } from "@/db/schema/bookings";
import { reviews, type NewReview, type Review } from "@/db/schema/reviews";
import { rooms } from "@/db/schema/rooms";

export interface ReviewWithBookingDetails {
  review: Review;
  bookingCode: string;
  roomName: string;
}

export async function insertReview(executor: DatabaseExecutor, values: NewReview): Promise<Review> {
  const [review] = await executor.insert(reviews).values(values).returning();
  return review!;
}

export async function findReviewByBookingId(
  executor: DatabaseExecutor,
  bookingId: string
): Promise<Review | undefined> {
  const rows = await executor.select().from(reviews).where(eq(reviews.bookingId, bookingId)).limit(1);
  return rows[0];
}

export async function listReviewsWithBookingDetails(): Promise<ReviewWithBookingDetails[]> {
  return db
    .select({ review: reviews, bookingCode: bookings.bookingCode, roomName: rooms.name })
    .from(reviews)
    .innerJoin(bookings, eq(reviews.bookingId, bookings.id))
    .innerJoin(rooms, eq(bookings.roomId, rooms.id))
    .orderBy(desc(reviews.createdAt));
}

export interface SentimentCounts {
  total: number;
  positive: number;
  negative: number;
}

export async function countSentiments(): Promise<SentimentCounts> {
  const rows = await db
    .select({
      total: sql<number>`count(*)`,
      positive: sql<number>`count(*) filter (where ${reviews.sentiment} = 'POSITIF')`,
      negative: sql<number>`count(*) filter (where ${reviews.sentiment} = 'NEGATIF')`
    })
    .from(reviews);

  const row = rows[0];

  return {
    total: Number(row?.total ?? 0),
    positive: Number(row?.positive ?? 0),
    negative: Number(row?.negative ?? 0)
  };
}

export async function updateReviewSentiment(
  id: string,
  values: { sentiment: "POSITIF" | "NEGATIF"; confidenceScore: number }
): Promise<void> {
  await db.update(reviews).set(values).where(eq(reviews.id, id));
}

export async function listReviewsMissingSentiment(): Promise<ReviewWithBookingDetails[]> {
  return db
    .select({ review: reviews, bookingCode: bookings.bookingCode, roomName: rooms.name })
    .from(reviews)
    .innerJoin(bookings, eq(reviews.bookingId, bookings.id))
    .innerJoin(rooms, eq(bookings.roomId, rooms.id))
    .where(isNull(reviews.sentiment))
    .orderBy(asc(reviews.createdAt));
}
