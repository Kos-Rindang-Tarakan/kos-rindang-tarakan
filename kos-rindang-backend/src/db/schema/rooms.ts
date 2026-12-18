import { sql } from "drizzle-orm";
import { check, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const rooms = pgTable(
  "rooms",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull().unique(),
    description: text("description"),
    monthlyPrice: integer("monthly_price").notNull(),
    facilities: text("facilities").array().notNull().default([]),
    // S3 object keys only, never full URLs. The rooms service expands
    // keys to public URLs via S3_PUBLIC_BASE_URL at read time.
    thumbnailKey: text("thumbnail_key"),
    galleryKeys: text("gallery_keys").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date())
  },
  (table) => [check("rooms_monthly_price_positive", sql`${table.monthlyPrice} > 0`)]
);

export type Room = typeof rooms.$inferSelect;
export type NewRoom = typeof rooms.$inferInsert;
