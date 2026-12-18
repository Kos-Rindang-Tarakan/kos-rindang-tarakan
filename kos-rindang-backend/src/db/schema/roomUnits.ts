import { index, pgEnum, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

import { rooms } from "@/db/schema/rooms";

export const roomUnitStatusEnum = pgEnum("room_unit_status", ["ACTIVE", "INACTIVE"]);

export const roomUnits = pgTable(
  "room_units",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    roomId: text("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "restrict" }),
    code: text("code").notNull(),
    status: roomUnitStatusEnum("status").notNull().default("ACTIVE"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date())
  },
  (table) => [
    uniqueIndex("room_units_room_id_code_idx").on(table.roomId, table.code),
    index("room_units_room_id_idx").on(table.roomId)
  ]
);

export type RoomUnit = typeof roomUnits.$inferSelect;
export type NewRoomUnit = typeof roomUnits.$inferInsert;
