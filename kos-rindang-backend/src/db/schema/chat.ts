import { bigserial, boolean, index, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const chatMessageRoleEnum = pgEnum("chat_message_role", ["USER", "ASSISTANT"]);

export const chatSessions = pgTable("chat_sessions", {
  // The session_id itself is the PK: backend-generated UUID, or the
  // client-supplied session identifier stored by the widget.
  id: text("id").primaryKey(),
  bookingCode: text("booking_code"),
  userRoomNumber: text("user_room_number"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date())
});

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    // Identity sequence gives a stable insertion order even when the user
    // and assistant rows share a transaction timestamp.
    seq: bigserial("seq", { mode: "number" }).notNull(),
    sessionId: text("session_id")
      .notNull()
      .references(() => chatSessions.id, { onDelete: "cascade" }),
    role: chatMessageRoleEnum("role").notNull(),
    content: text("content").notNull(),
    intent: text("intent"),
    llmProvider: text("llm_provider"),
    ticketCreated: boolean("ticket_created").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index("chat_messages_session_id_idx").on(table.sessionId)]
);

export type ChatSession = typeof chatSessions.$inferSelect;
export type NewChatSession = typeof chatSessions.$inferInsert;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type NewChatMessage = typeof chatMessages.$inferInsert;
