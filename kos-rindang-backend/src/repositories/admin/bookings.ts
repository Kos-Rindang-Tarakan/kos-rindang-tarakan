import { and, desc, eq, sql } from "drizzle-orm";

import { db, type DatabaseExecutor } from "@/db";
import { bookings, type Booking } from "@/db/schema/bookings";
import { rooms } from "@/db/schema/rooms";
import { roomUnits } from "@/db/schema/roomUnits";
import type { BookingWithRoomName } from "@/repositories/bookings";

export type BookingStatus = Booking["status"];

export interface ListBookingsParams {
  status?: BookingStatus;
  limit: number;
  offset: number;
}

export interface BookingStatusUpdate {
  status: BookingStatus;
  adminNote?: string;
  rejectionReason?: string;
}

export async function listBookings(
  params: ListBookingsParams
): Promise<{ bookings: BookingWithRoomName[]; total: number }> {
  const condition = params.status ? eq(bookings.status, params.status) : undefined;

  const rows = await db
    .select({ booking: bookings, roomName: rooms.name, unitCode: roomUnits.code })
    .from(bookings)
    .innerJoin(rooms, eq(bookings.roomId, rooms.id))
    .leftJoin(roomUnits, eq(bookings.assignedUnitId, roomUnits.id))
    .where(condition)
    .orderBy(desc(bookings.createdAt))
    .limit(params.limit)
    .offset(params.offset);

  const countRows = await db
    .select({ value: sql<number>`count(*)` })
    .from(bookings)
    .where(condition);

  return { bookings: rows, total: Number(countRows[0]?.value ?? 0) };
}

export async function findBookingById(executor: DatabaseExecutor, id: string): Promise<Booking | undefined> {
  const rows = await executor.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  return rows[0];
}

// Authoritative double-click guard: only transitions from the expected status.
export async function updateBookingStatusIfCurrent(
  executor: DatabaseExecutor,
  id: string,
  fromStatus: BookingStatus,
  values: BookingStatusUpdate
): Promise<Booking | undefined> {
  const [booking] = await executor
    .update(bookings)
    .set(values)
    .where(and(eq(bookings.id, id), eq(bookings.status, fromStatus)))
    .returning();

  return booking;
}
