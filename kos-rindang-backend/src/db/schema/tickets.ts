import { index, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const ticketStatusEnum = pgEnum("ticket_status", ["OPEN", "RESOLVED"]);

export const tickets = pgTable(
  "tickets",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    senderContact: text("sender_contact").notNull(),
    message: text("message").notNull(),
    priority: text("priority"),
    category: text("category"),
    roomNumber: text("room_number"),
    summary: text("summary"),
    status: ticketStatusEnum("status").notNull().default("OPEN"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date())
  },
  (table) => [index("tickets_status_idx").on(table.status)]
);

export type Ticket = typeof tickets.$inferSelect;
export type NewTicket = typeof tickets.$inferInsert;
