import { sql } from "drizzle-orm";
import { check, date, index, integer, pgEnum, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

import { addonPricingUnitEnum, addons } from "@/db/schema/addons";
import { rooms } from "@/db/schema/rooms";
import { roomUnits } from "@/db/schema/roomUnits";

export const bookingStatusEnum = pgEnum("booking_status", ["PENDING_SOFT_HOLD", "APPROVED", "COMPLETED", "REJECTED"]);

export const bookings = pgTable(
  "bookings",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    bookingCode: text("booking_code").notNull().unique(),
    status: bookingStatusEnum("status").notNull().default("PENDING_SOFT_HOLD"),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    occupation: text("occupation").notNull(),
    roomId: text("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "restrict" }),
    assignedUnitId: text("assigned_unit_id").references(() => roomUnits.id, { onDelete: "restrict" }),
    checkInDate: date("check_in_date", { mode: "string" }).notNull(),
    durationMonths: integer("duration_months").notNull(),
    totalEstimatedCost: integer("total_estimated_cost").notNull(),
    softHoldExpiresAt: timestamp("soft_hold_expires_at", { withTimezone: true }).notNull(),
    adminNote: text("admin_note"),
    rejectionReason: text("rejection_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date())
  },
  (table) => [
    index("bookings_status_idx").on(table.status),
    index("bookings_room_id_idx").on(table.roomId),
    index("bookings_created_at_idx").on(table.createdAt),
    check("bookings_duration_months_positive", sql`${table.durationMonths} >= 1`)
  ]
);

// monthlyPrice is a snapshot: editing an addon later must not rewrite history.
export const bookingAddons = pgTable(
  "booking_addons",
  {
    bookingId: text("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    addonId: text("addon_id")
      .notNull()
      .references(() => addons.id, { onDelete: "restrict" }),
    unitPrice: integer("unit_price").notNull(),
    pricingUnit: addonPricingUnitEnum("pricing_unit").notNull(),
    quantity: integer("quantity").notNull().default(1),
    billedPeriods: integer("billed_periods").notNull().default(1),
    amount: integer("amount").notNull()
  },
  (table) => [
    primaryKey({ columns: [table.bookingId, table.addonId] }),
    check("booking_addons_unit_price_positive", sql`${table.unitPrice} > 0`),
    check("booking_addons_quantity_positive", sql`${table.quantity} >= 1`),
    check("booking_addons_billed_periods_positive", sql`${table.billedPeriods} >= 1`),
    check(
      "booking_addons_amount_consistent",
      sql`${table.unitPrice} * ${table.quantity} * ${table.billedPeriods} = ${table.amount}`
    )
  ]
);
export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;
export type BookingAddon = typeof bookingAddons.$inferSelect;
export type NewBookingAddon = typeof bookingAddons.$inferInsert;
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];
