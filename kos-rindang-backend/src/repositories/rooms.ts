import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";

import { db, type DatabaseExecutor } from "@/db";
import { bookings } from "@/db/schema/bookings";
import { rooms, type Room } from "@/db/schema/rooms";
import { roomUnits } from "@/db/schema/roomUnits";

export interface RoomUnitCounts {
  totalUnits: number;
  activeUnits: number;
  approvedUnitCount: number;
  softHeldUnitCount: number;
  occupiedUnitCount: number;
}

export interface RoomStockCounts extends RoomUnitCounts {
  room: Room;
}

async function fetchUnitCounts(
  executor: DatabaseExecutor,
  roomIds: string[],
  now: Date
): Promise<Map<string, RoomUnitCounts>> {
  const counts = new Map<string, RoomUnitCounts>();
  if (roomIds.length === 0) return counts;

  const unitRows = await executor
    .select({
      roomId: roomUnits.roomId,
      totalUnits: sql<number>`count(*)`,
      activeUnits: sql<number>`count(*) filter (where ${roomUnits.status} = 'ACTIVE')`
    })
    .from(roomUnits)
    .where(inArray(roomUnits.roomId, roomIds))
    .groupBy(roomUnits.roomId);

  const bookingRows = await executor
    .select({
      roomId: bookings.roomId,
      approvedUnitCount: sql<number>`count(distinct ${bookings.assignedUnitId}) filter (where ${bookings.status} = 'APPROVED')`,
      softHeldUnitCount: sql<number>`count(distinct ${bookings.assignedUnitId}) filter (where ${bookings.status} = 'PENDING_SOFT_HOLD' and ${bookings.softHoldExpiresAt} > ${now})`,
      occupiedUnitCount: sql<number>`count(distinct ${bookings.assignedUnitId}) filter (where ${bookings.status} = 'APPROVED' or (${bookings.status} = 'PENDING_SOFT_HOLD' and ${bookings.softHoldExpiresAt} > ${now}))`
    })
    .from(bookings)
    .where(and(inArray(bookings.roomId, roomIds), isNotNull(bookings.assignedUnitId)))
    .groupBy(bookings.roomId);

  for (const roomId of roomIds) {
    counts.set(roomId, {
      totalUnits: 0,
      activeUnits: 0,
      approvedUnitCount: 0,
      softHeldUnitCount: 0,
      occupiedUnitCount: 0
    });
  }
  for (const row of unitRows) {
    const entry = counts.get(row.roomId);
    if (entry) {
      entry.totalUnits = Number(row.totalUnits);
      entry.activeUnits = Number(row.activeUnits);
    }
  }
  for (const row of bookingRows) {
    const entry = counts.get(row.roomId);
    if (entry) {
      entry.approvedUnitCount = Number(row.approvedUnitCount);
      entry.softHeldUnitCount = Number(row.softHeldUnitCount);
      entry.occupiedUnitCount = Number(row.occupiedUnitCount);
    }
  }
  return counts;
}

export async function findRoomsWithStockCounts(now = new Date()): Promise<RoomStockCounts[]> {
  const roomRows = await db.select().from(rooms).orderBy(asc(rooms.monthlyPrice), asc(rooms.name));
  const counts = await fetchUnitCounts(
    db,
    roomRows.map((r) => r.id),
    now
  );
  const empty: RoomUnitCounts = {
    totalUnits: 0,
    activeUnits: 0,
    approvedUnitCount: 0,
    softHeldUnitCount: 0,
    occupiedUnitCount: 0
  };
  return roomRows.map((room) => ({ room, ...(counts.get(room.id) ?? empty) }));
}

export async function findRoomStockCounts(
  roomId: string,
  now = new Date(),
  executor: DatabaseExecutor = db
): Promise<RoomUnitCounts> {
  const counts = await fetchUnitCounts(executor, [roomId], now);
  return (
    counts.get(roomId) ?? {
      totalUnits: 0,
      activeUnits: 0,
      approvedUnitCount: 0,
      softHeldUnitCount: 0,
      occupiedUnitCount: 0
    }
  );
}

export async function findRoomById(id: string): Promise<Room | undefined> {
  const rows = await db.select().from(rooms).where(eq(rooms.id, id)).limit(1);
  return rows[0];
}

export async function findRoomsByIds(ids: string[]): Promise<Room[]> {
  if (ids.length === 0) return [];

  return db.select().from(rooms).where(inArray(rooms.id, ids));
}

export async function findRoomByIdForUpdate(executor: DatabaseExecutor, id: string): Promise<Room | undefined> {
  const rows = await executor.select().from(rooms).where(eq(rooms.id, id)).limit(1).for("update");
  return rows[0];
}
