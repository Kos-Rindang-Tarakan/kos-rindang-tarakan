import { sql } from "drizzle-orm";
import { check, integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const addonPricingUnitEnum = pgEnum("addon_pricing_unit", ["MONTH", "DAY"]);

export const addons = pgTable(
  "addons",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull().unique(),
    price: integer("price").notNull(),
    pricingUnit: addonPricingUnitEnum("pricing_unit").notNull().default("MONTH"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date())
  },
  (table) => [check("addons_price_positive", sql`${table.price} > 0`)]
);

export type AddonPricingUnit = (typeof addonPricingUnitEnum.enumValues)[number];
export type Addon = typeof addons.$inferSelect;
export type NewAddon = typeof addons.$inferInsert;
