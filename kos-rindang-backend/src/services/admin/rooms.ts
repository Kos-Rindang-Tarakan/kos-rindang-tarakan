import { db } from "@/db";
import type { NewRoom, Room } from "@/db/schema/rooms";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { deleteObject } from "@/lib/storage";
import * as adminRoomsRepository from "@/repositories/admin/rooms";
import * as roomsRepository from "@/repositories/rooms";
import type { CreateRoomInput, UpdateRoomInput } from "@/schemas/rooms";

export interface AdminRoom {
  id: string;
  name: string;
  description: string | null;
  monthly_price: number;
  total_units: number;
  available_stock: number;
  soft_held_units: number;
  facilities: string[];
  thumbnail_key: string | null;
  gallery_keys: string[];
}

function toAdminRoom(room: Room, counts: Omit<roomsRepository.RoomStockCounts, "room">): AdminRoom {
  return {
    id: room.id,
    name: room.name,
    description: room.description,
    monthly_price: room.monthlyPrice,
    total_units: counts.totalUnits,
    available_stock: Math.max(counts.activeUnits - counts.occupiedUnitCount, 0),
    soft_held_units: counts.softHeldUnitCount,
    facilities: room.facilities,
    thumbnail_key: room.thumbnailKey,
    gallery_keys: room.galleryKeys
  };
}

// Best-effort: a failed cleanup must never fail the request that already committed.
async function deleteObjectsBestEffort(keys: Array<string | null>): Promise<void> {
  for (const key of keys) {
    if (!key) continue;

    try {
      await deleteObject(key);
    } catch (error) {
      logger.error(`Failed to delete replaced room image object ${key}`, error);
    }
  }
}

export async function createRoom(input: CreateRoomInput): Promise<AdminRoom> {
  const existing = await adminRoomsRepository.findRoomByName(db, input.name);

  if (existing) {
    throw new AppError("ROOM_NAME_ALREADY_EXISTS", "Nama tipe kamar sudah terdaftar");
  }

  const created = await adminRoomsRepository.insertRoom(db, {
    name: input.name,
    description: input.description ?? null,
    monthlyPrice: input.monthly_price,
    facilities: input.facilities,
    thumbnailKey: input.thumbnail_key ?? null,
    galleryKeys: input.gallery_keys
  });

  const counts = await roomsRepository.findRoomStockCounts(created.id);
  return toAdminRoom(created, counts);
}

export async function updateRoom(roomId: string, input: UpdateRoomInput): Promise<AdminRoom> {
  const removedImageKeys: string[] = [];

  const room = await db.transaction(async (tx) => {
    const lockedRoom = await roomsRepository.findRoomByIdForUpdate(tx, roomId);

    if (!lockedRoom) {
      throw new AppError("ROOM_NOT_FOUND", "Data tipe kamar tidak ditemukan");
    }

    if (
      input.thumbnail_key !== undefined &&
      lockedRoom.thumbnailKey &&
      lockedRoom.thumbnailKey !== input.thumbnail_key
    ) {
      removedImageKeys.push(lockedRoom.thumbnailKey);
    }

    const nextGalleryKeys = input.gallery_keys;
    if (nextGalleryKeys !== undefined) {
      removedImageKeys.push(...lockedRoom.galleryKeys.filter((key) => !nextGalleryKeys.includes(key)));
    }

    if (input.name !== undefined && input.name !== lockedRoom.name) {
      const duplicate = await adminRoomsRepository.findRoomByName(tx, input.name);

      if (duplicate && duplicate.id !== lockedRoom.id) {
        throw new AppError("ROOM_NAME_ALREADY_EXISTS", "Nama tipe kamar sudah terdaftar");
      }
    }

    const values: Partial<NewRoom> = {};
    if (input.name !== undefined) values.name = input.name;
    if (input.description !== undefined) values.description = input.description;
    if (input.monthly_price !== undefined) values.monthlyPrice = input.monthly_price;
    if (input.facilities !== undefined) values.facilities = input.facilities;
    if (input.thumbnail_key !== undefined) values.thumbnailKey = input.thumbnail_key;
    if (input.gallery_keys !== undefined) values.galleryKeys = input.gallery_keys;

    if (Object.keys(values).length === 0) {
      return lockedRoom;
    }

    const updated = await adminRoomsRepository.updateRoom(tx, lockedRoom.id, values);

    if (!updated) {
      throw new AppError("ROOM_NOT_FOUND", "Data tipe kamar tidak ditemukan");
    }

    return updated;
  });

  const counts = await roomsRepository.findRoomStockCounts(roomId);

  await deleteObjectsBestEffort(removedImageKeys);

  return toAdminRoom(room, counts);
}

export async function deleteRoom(roomId: string): Promise<null> {
  const imageKeysToDelete: Array<string | null> = [];

  await db.transaction(async (tx) => {
    const lockedRoom = await roomsRepository.findRoomByIdForUpdate(tx, roomId);

    if (!lockedRoom) {
      throw new AppError("ROOM_NOT_FOUND", "Data tipe kamar tidak ditemukan");
    }

    if (await adminRoomsRepository.bookingExistsForRoom(tx, lockedRoom.id)) {
      throw new AppError("ROOM_IN_USE", "Tipe kamar masih memiliki riwayat pemesanan");
    }

    imageKeysToDelete.push(lockedRoom.thumbnailKey, ...lockedRoom.galleryKeys);

    await adminRoomsRepository.deleteRoom(tx, lockedRoom.id);
  });

  await deleteObjectsBestEffort(imageKeysToDelete);

  return null;
}
