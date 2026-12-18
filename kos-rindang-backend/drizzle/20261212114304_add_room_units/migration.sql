CREATE TYPE "room_unit_status" AS ENUM('ACTIVE', 'INACTIVE');--> statement-breakpoint
CREATE TABLE "room_units" (
	"id" text PRIMARY KEY,
	"room_id" text NOT NULL,
	"code" text NOT NULL,
	"status" "room_unit_status" DEFAULT 'ACTIVE'::"room_unit_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rooms" DROP CONSTRAINT "rooms_total_units_nonnegative";--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "assigned_unit_id" text;--> statement-breakpoint
ALTER TABLE "rooms" DROP COLUMN "total_units";--> statement-breakpoint
CREATE UNIQUE INDEX "room_units_room_id_code_idx" ON "room_units" ("room_id","code");--> statement-breakpoint
CREATE INDEX "room_units_room_id_idx" ON "room_units" ("room_id");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_assigned_unit_id_room_units_id_fkey" FOREIGN KEY ("assigned_unit_id") REFERENCES "room_units"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "room_units" ADD CONSTRAINT "room_units_room_id_rooms_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE RESTRICT;