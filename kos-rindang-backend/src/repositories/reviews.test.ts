import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { db } from "@/db";
import { reviews } from "@/db/schema/reviews";
import * as reviewsRepository from "@/repositories/reviews";
import { createTestDatabase, truncateAll } from "@/test/db";
import { insertBooking, insertRoom, insertUnit } from "@/test/fixtures";

beforeAll(createTestDatabase);
beforeEach(truncateAll);

describe("reviews sentiment aggregates", () => {
  test("counts sentiments and lists only unanalyzed reviews", async () => {
    const room = await insertRoom({ name: "Deluxe" });
    const unit = await insertUnit(room.id, "D01");
    const booking = await insertBooking(room.id, unit.id, { status: "COMPLETED", bookingCode: "TEST-REV-1" });

    await db
      .insert(reviews)
      .values({ bookingId: booking.id, rating: 5, comment: "great", sentiment: "POSITIF", confidenceScore: 0.9 });
    // booking_id is unique on reviews, so each row needs its own booking
    const unit2 = await insertUnit(room.id, "D02");
    const booking2 = await insertBooking(room.id, unit2.id, { status: "COMPLETED", bookingCode: "TEST-REV-2" });
    await db
      .insert(reviews)
      .values({ bookingId: booking2.id, rating: 2, comment: "bad", sentiment: "NEGATIF", confidenceScore: 0.8 });
    const unit3 = await insertUnit(room.id, "D03");
    const booking3 = await insertBooking(room.id, unit3.id, { status: "COMPLETED", bookingCode: "TEST-REV-3" });
    await db.insert(reviews).values({ bookingId: booking3.id, rating: 4, comment: "pending analysis" });

    const counts = await reviewsRepository.countSentiments();
    expect(counts).toEqual({ total: 3, positive: 1, negative: 1 });

    const missing = await reviewsRepository.listReviewsMissingSentiment();
    expect(missing).toHaveLength(1);
    expect(missing[0]?.bookingCode).toBe("TEST-REV-3");
    expect(missing[0]?.roomName).toBe("Deluxe");
    expect(missing[0]?.review.comment).toBe("pending analysis");
  });
});
