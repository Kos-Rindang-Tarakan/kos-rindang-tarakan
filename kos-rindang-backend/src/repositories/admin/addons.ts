import { eq } from "drizzle-orm";

import { type DatabaseExecutor } from "@/db";
import { addons, type Addon, type NewAddon } from "@/db/schema/addons";
import { bookingAddons } from "@/db/schema/bookings";

export async function findAddonByName(executor: DatabaseExecutor, name: string): Promise<Addon | undefined> {
  const rows = await executor.select().from(addons).where(eq(addons.name, name)).limit(1);
  return rows[0];
}

export async function bookingAddonExistsForAddon(executor: DatabaseExecutor, addonId: string): Promise<boolean> {
  const rows = await executor
    .select({ addonId: bookingAddons.addonId })
    .from(bookingAddons)
    .where(eq(bookingAddons.addonId, addonId))
    .limit(1);

  return rows.length > 0;
}

export async function insertAddon(executor: DatabaseExecutor, values: NewAddon): Promise<Addon> {
  const [addon] = await executor.insert(addons).values(values).returning();
  return addon!;
}

export async function updateAddon(
  executor: DatabaseExecutor,
  id: string,
  values: Partial<NewAddon>
): Promise<Addon | undefined> {
  const [addon] = await executor.update(addons).set(values).where(eq(addons.id, id)).returning();
  return addon;
}

export async function deleteAddon(executor: DatabaseExecutor, id: string): Promise<void> {
  await executor.delete(addons).where(eq(addons.id, id));
}
