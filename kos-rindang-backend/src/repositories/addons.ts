import { asc, inArray } from "drizzle-orm";

import { db } from "@/db";
import { addons, type Addon } from "@/db/schema/addons";

export async function findAllAddons(): Promise<Addon[]> {
  return db.select().from(addons).orderBy(asc(addons.name));
}

export async function findAddonsByIds(ids: string[]): Promise<Addon[]> {
  if (ids.length === 0) return [];

  return db.select().from(addons).where(inArray(addons.id, ids));
}
