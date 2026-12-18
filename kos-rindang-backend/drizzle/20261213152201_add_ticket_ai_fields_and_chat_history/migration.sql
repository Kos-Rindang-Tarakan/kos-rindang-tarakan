CREATE TYPE "chat_message_role" AS ENUM('USER', 'ASSISTANT');--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" text PRIMARY KEY,
	"seq" bigserial,
	"session_id" text NOT NULL,
	"role" "chat_message_role" NOT NULL,
	"content" text NOT NULL,
	"intent" text,
	"llm_provider" text,
	"ticket_created" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_sessions" (
	"id" text PRIMARY KEY,
	"booking_code" text,
	"user_room_number" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "priority" text;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "category" text;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "room_number" text;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "summary" text;--> statement-breakpoint
ALTER TABLE "tickets" DROP COLUMN "channel";--> statement-breakpoint
CREATE INDEX "chat_messages_session_id_idx" ON "chat_messages" ("session_id");--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_session_id_chat_sessions_id_fkey" FOREIGN KEY ("session_id") REFERENCES "chat_sessions"("id") ON DELETE CASCADE;--> statement-breakpoint
DROP TYPE "ticket_channel";