import { and, eq, gt, or, sql } from "drizzle-orm";

import { db, type DatabaseExecutor } from "@/db";
import { bookingAddons, bookings, type Booking, type NewBooking, type NewBookingAddon } from "@/db/schema/bookings";
import { rooms } from "@/db/schema/rooms";
import { roomUnits } from "@/db/schema/roomUnits";

export interface BookingWithRoomName {
  booking: Booking;
  roomName: string;
  unitCode: string | null;
}
export type BookingStatus = Booking["status"];

export async function countBookingsByStatus(status: BookingStatus): Promise<number> {
  const rows = await db
    .select({ value: sql<number>`count(*)` })
    .from(bookings)
    .where(eq(bookings.status, status));

  return Number(rows[0]?.value ?? 0);
}

export async function findBookingByCodeForUpdate(
  executor: DatabaseExecutor,
  bookingCode: string
): Promise<Booking | undefined> {
  const rows = await executor
    .select()
    .from(bookings)
    .where(eq(bookings.bookingCode, bookingCode))
    .limit(1)
    .for("update");

  return rows[0];
}

export async function bookingCodeExists(bookingCode: string): Promise<boolean> {
  const rows = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(eq(bookings.bookingCode, bookingCode))
    .limit(1);

  return rows.length > 0;
}

export async function insertBooking(executor: DatabaseExecutor, values: NewBooking): Promise<Booking> {
  const [booking] = await executor.insert(bookings).values(values).returning();
  return booking!;
}

export async function insertBookingAddons(executor: DatabaseExecutor, values: NewBookingAddon[]): Promise<void> {
  if (values.length === 0) return;

  await executor.insert(bookingAddons).values(values);
}

export async function findBookingByCodeWithRoomName(bookingCode: string): Promise<BookingWithRoomName | undefined> {
  const rows = await db
    .select({ booking: bookings, roomName: rooms.name, unitCode: roomUnits.code })
    .from(bookings)
    .innerJoin(rooms, eq(bookings.roomId, rooms.id))
    .leftJoin(roomUnits, eq(bookings.assignedUnitId, roomUnits.id))
    .where(eq(bookings.bookingCode, bookingCode))
    .limit(1);

  return rows[0];
}

export async function findActiveBookingByUnitId(
  executor: DatabaseExecutor,
  unitId: string,
  now: Date
): Promise<Booking | undefined> {
  const rows = await executor
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.assignedUnitId, unitId),
        or(
          eq(bookings.status, "APPROVED"),
          and(eq(bookings.status, "PENDING_SOFT_HOLD"), gt(bookings.softHoldExpiresAt, now))
        )
      )
    )
    .limit(1);
  return rows[0];
}
