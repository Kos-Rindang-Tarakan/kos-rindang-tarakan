import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { bookings } from "@/db/schema/bookings";
import { roomUnits, type NewRoomUnit, type RoomUnit } from "@/db/schema/roomUnits";

export async function findUnitById(id: string): Promise<RoomUnit | undefined> {
  const rows = await db.select().from(roomUnits).where(eq(roomUnits.id, id)).limit(1);
  return rows[0];
}

export async function findUnitByCode(roomId: string, code: string): Promise<RoomUnit | undefined> {
  const rows = await db
    .select()
    .from(roomUnits)
    .where(and(eq(roomUnits.roomId, roomId), eq(roomUnits.code, code)))
    .limit(1);
  return rows[0];
}

export async function bookingExistsForUnit(unitId: string): Promise<boolean> {
  const rows = await db.select({ id: bookings.id }).from(bookings).where(eq(bookings.assignedUnitId, unitId)).limit(1);
  return rows.length > 0;
}

export async function insertUnit(values: NewRoomUnit): Promise<RoomUnit> {
  const [unit] = await db.insert(roomUnits).values(values).returning();
  return unit!;
}

export async function updateUnit(id: string, values: Partial<NewRoomUnit>): Promise<RoomUnit | undefined> {
  const [unit] = await db.update(roomUnits).set(values).where(eq(roomUnits.id, id)).returning();
  return unit;
}

export async function deleteUnit(id: string): Promise<void> {
  await db.delete(roomUnits).where(eq(roomUnits.id, id));
}
