import { db } from "@/db";
import { bookings, type BookingStatus } from "@/db/schema/bookings";
import { rooms } from "@/db/schema/rooms";
import { roomUnits, type RoomUnit } from "@/db/schema/roomUnits";

type RoomUnitStatus = RoomUnit["status"];

export async function insertRoom(overrides: { name?: string; monthlyPrice?: number } = {}) {
  const [room] = await db
    .insert(rooms)
    .values({
      name: overrides.name ?? "Test Room",
      monthlyPrice: overrides.monthlyPrice ?? 1_000_000,
      facilities: []
    })
    .returning();
  return room!;
}

export async function insertUnit(roomId: string, code: string, status: RoomUnitStatus = "ACTIVE") {
  const [unit] = await db.insert(roomUnits).values({ roomId, code, status }).returning();
  return unit!;
}

export async function insertBooking(
  roomId: string,
  unitId: string | null,
  overrides: {
    status?: BookingStatus;
    bookingCode?: string;
    softHoldExpiresAt?: Date;
  } = {}
) {
  const [booking] = await db
    .insert(bookings)
    .values({
      bookingCode: overrides.bookingCode ?? `TEST-${crypto.randomUUID().slice(0, 8)}`,
      status: overrides.status ?? "PENDING_SOFT_HOLD",
      customerName: "Test Customer",
      customerPhone: "6280000000000",
      occupation: "Tester",
      roomId,
      assignedUnitId: unitId,
      checkInDate: "2026-12-20",
      durationMonths: 1,
      totalEstimatedCost: 1_000_000,
      softHoldExpiresAt: overrides.softHoldExpiresAt ?? new Date(Date.now() + 60 * 60 * 1000)
    })
    .returning();
  return booking!;
}
