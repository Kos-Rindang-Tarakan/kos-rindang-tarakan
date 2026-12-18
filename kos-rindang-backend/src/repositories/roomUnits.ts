import { and, asc, desc, eq, gt, inArray, or } from "drizzle-orm";

import { db, type DatabaseExecutor } from "@/db";
import { bookings, type BookingStatus } from "@/db/schema/bookings";
import { roomUnits, type RoomUnit } from "@/db/schema/roomUnits";

export interface OccupyingBooking {
  unitId: string | null;
  bookingCode: string;
  status: BookingStatus;
}

export async function findUnitsByRoomId(roomId: string, status?: RoomUnit["status"]): Promise<RoomUnit[]> {
  const condition = status
    ? and(eq(roomUnits.roomId, roomId), eq(roomUnits.status, status))
    : eq(roomUnits.roomId, roomId);

  return db.select().from(roomUnits).where(condition).orderBy(asc(roomUnits.code));
}

export async function findUnitByIdForUpdate(executor: DatabaseExecutor, id: string): Promise<RoomUnit | undefined> {
  const rows = await executor.select().from(roomUnits).where(eq(roomUnits.id, id)).limit(1).for("update");
  return rows[0];
}

// Active occupancy = APPROVED, or unexpired PENDING_SOFT_HOLD.
export async function findActiveBookingsByUnitIds(unitIds: string[], now = new Date()): Promise<OccupyingBooking[]> {
  if (unitIds.length === 0) return [];

  return db
    .select({ unitId: bookings.assignedUnitId, bookingCode: bookings.bookingCode, status: bookings.status })
    .from(bookings)
    .where(
      and(
        inArray(bookings.assignedUnitId, unitIds),
        or(
          eq(bookings.status, "APPROVED"),
          and(eq(bookings.status, "PENDING_SOFT_HOLD"), gt(bookings.softHoldExpiresAt, now))
        )
      )
    )
    .orderBy(desc(bookings.createdAt));
}
