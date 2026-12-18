CREATE TYPE "booking_status" AS ENUM('PENDING_SOFT_HOLD', 'APPROVED', 'COMPLETED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "ticket_channel" AS ENUM('WHATSAPP', 'WEB_WIDGET');--> statement-breakpoint
CREATE TYPE "ticket_status" AS ENUM('OPEN', 'RESOLVED');--> statement-breakpoint
CREATE TYPE "review_sentiment" AS ENUM('POSITIF', 'NEGATIF', 'NETRAL');--> statement-breakpoint
CREATE TABLE "booking_addons" (
	"booking_id" text,
	"addon_id" text,
	"monthly_price" integer NOT NULL,
	CONSTRAINT "booking_addons_pkey" PRIMARY KEY("booking_id","addon_id")
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" text PRIMARY KEY,
	"booking_code" text NOT NULL UNIQUE,
	"status" "booking_status" DEFAULT 'PENDING_SOFT_HOLD'::"booking_status" NOT NULL,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"occupation" text NOT NULL,
	"room_id" text NOT NULL,
	"check_in_date" date NOT NULL,
	"duration_months" integer NOT NULL,
	"total_estimated_cost" integer NOT NULL,
	"soft_hold_expires_at" timestamp with time zone NOT NULL,
	"admin_note" text,
	"rejection_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_duration_months_positive" CHECK ("duration_months" >= 1)
);
--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" text PRIMARY KEY,
	"channel" "ticket_channel" NOT NULL,
	"sender_contact" text NOT NULL,
	"message" text NOT NULL,
	"status" "ticket_status" DEFAULT 'OPEN'::"ticket_status" NOT NULL,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL UNIQUE,
	"description" text,
	"monthly_price" integer NOT NULL,
	"total_units" integer DEFAULT 0 NOT NULL,
	"facilities" text[] DEFAULT '{}'::text[] NOT NULL,
	"thumbnail_key" text,
	"gallery_keys" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rooms_monthly_price_positive" CHECK ("monthly_price" > 0),
	CONSTRAINT "rooms_total_units_nonnegative" CHECK ("total_units" >= 0)
);
--> statement-breakpoint
CREATE TABLE "addons" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL UNIQUE,
	"monthly_price" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "addons_monthly_price_positive" CHECK ("monthly_price" > 0)
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" text PRIMARY KEY,
	"booking_id" text NOT NULL UNIQUE,
	"rating" integer NOT NULL,
	"comment" text NOT NULL,
	"sentiment" "review_sentiment",
	"confidence_score" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5),
	CONSTRAINT "reviews_confidence_range" CHECK ("confidence_score" >= 0 AND "confidence_score" <= 1)
);
--> statement-breakpoint
CREATE INDEX "bookings_status_idx" ON "bookings" ("status");--> statement-breakpoint
CREATE INDEX "bookings_room_id_idx" ON "bookings" ("room_id");--> statement-breakpoint
CREATE INDEX "bookings_created_at_idx" ON "bookings" ("created_at");--> statement-breakpoint
CREATE INDEX "tickets_status_idx" ON "tickets" ("status");--> statement-breakpoint
ALTER TABLE "booking_addons" ADD CONSTRAINT "booking_addons_booking_id_bookings_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "booking_addons" ADD CONSTRAINT "booking_addons_addon_id_addons_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "addons"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_room_id_rooms_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_booking_id_bookings_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE;