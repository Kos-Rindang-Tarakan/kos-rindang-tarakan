import { sql } from "drizzle-orm";
import { check, integer, pgEnum, pgTable, real, text, timestamp } from "drizzle-orm/pg-core";

import { bookings } from "@/db/schema/bookings";

export const sentimentEnum = pgEnum("review_sentiment", ["POSITIF", "NEGATIF", "NETRAL"]);

export const reviews = pgTable(
  "reviews",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    // UNIQUE: one review per booking (REVIEW_ALREADY_SUBMITTED)
    bookingId: text("booking_id")
      .notNull()
      .unique()
      .references(() => bookings.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    comment: text("comment").notNull(),
    // Filled in later by the DS sentiment service; nullable until then.
    sentiment: sentimentEnum("sentiment"),
    confidenceScore: real("confidence_score"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date())
  },
  (table) => [
    check("reviews_rating_range", sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
    check("reviews_confidence_range", sql`${table.confidenceScore} >= 0 AND ${table.confidenceScore} <= 1`)
  ]
);

export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;
