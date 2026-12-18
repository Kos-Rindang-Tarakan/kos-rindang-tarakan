CREATE TYPE "addon_pricing_unit" AS ENUM('MONTH', 'DAY');--> statement-breakpoint
ALTER TABLE "booking_addons" RENAME COLUMN "monthly_price" TO "unit_price";--> statement-breakpoint
ALTER TABLE "addons" RENAME COLUMN "monthly_price" TO "price";--> statement-breakpoint
ALTER TABLE "addons" RENAME CONSTRAINT "addons_monthly_price_positive" TO "addons_price_positive";--> statement-breakpoint
ALTER TABLE "booking_addons" ADD COLUMN "pricing_unit" "addon_pricing_unit" NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_addons" ADD COLUMN "quantity" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_addons" ADD COLUMN "billed_periods" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_addons" ADD COLUMN "amount" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "addons" ADD COLUMN "pricing_unit" "addon_pricing_unit" DEFAULT 'MONTH'::"addon_pricing_unit" NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_addons" ADD CONSTRAINT "booking_addons_unit_price_positive" CHECK ("unit_price" > 0);--> statement-breakpoint
ALTER TABLE "booking_addons" ADD CONSTRAINT "booking_addons_quantity_positive" CHECK ("quantity" >= 1);--> statement-breakpoint
ALTER TABLE "booking_addons" ADD CONSTRAINT "booking_addons_billed_periods_positive" CHECK ("billed_periods" >= 1);--> statement-breakpoint
ALTER TABLE "booking_addons" ADD CONSTRAINT "booking_addons_amount_consistent" CHECK ("unit_price" * "quantity" * "billed_periods" = "amount");--> statement-breakpoint
ALTER TABLE "addons" DROP CONSTRAINT "addons_price_positive", ADD CONSTRAINT "addons_price_positive" CHECK ("price" > 0);