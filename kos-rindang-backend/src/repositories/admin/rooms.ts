import { eq } from "drizzle-orm";

import { type DatabaseExecutor } from "@/db";
import { bookings } from "@/db/schema/bookings";
import { rooms, type NewRoom, type Room } from "@/db/schema/rooms";

export async function findRoomByName(executor: DatabaseExecutor, name: string): Promise<Room | undefined> {
  const rows = await executor.select().from(rooms).where(eq(rooms.name, name)).limit(1);
  return rows[0];
}

export async function bookingExistsForRoom(executor: DatabaseExecutor, roomId: string): Promise<boolean> {
  const rows = await executor.select({ id: bookings.id }).from(bookings).where(eq(bookings.roomId, roomId)).limit(1);
  return rows.length > 0;
}

export async function insertRoom(executor: DatabaseExecutor, values: NewRoom): Promise<Room> {
  const [room] = await executor.insert(rooms).values(values).returning();
  return room!;
}

export async function updateRoom(
  executor: DatabaseExecutor,
  id: string,
  values: Partial<NewRoom>
): Promise<Room | undefined> {
  const [room] = await executor.update(rooms).set(values).where(eq(rooms.id, id)).returning();
  return room;
}

export async function deleteRoom(executor: DatabaseExecutor, id: string): Promise<void> {
  await executor.delete(rooms).where(eq(rooms.id, id));
}
