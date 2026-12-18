import type { RoomUnit } from "@/db/schema/roomUnits";
import { AppError } from "@/lib/errors";
import * as adminRoomUnitsRepository from "@/repositories/admin/roomUnits";
import * as roomsRepository from "@/repositories/rooms";
import * as roomUnitsRepository from "@/repositories/roomUnits";
import type { CreateRoomUnitInput, UpdateRoomUnitInput } from "@/schemas/roomUnits";
import { getOccupancyMap, type UnitAvailability } from "@/services/roomUnits";

export interface AdminRoomUnit {
  id: string;
  code: string;
  status: RoomUnit["status"];
  availability: UnitAvailability;
  current_booking_code: string | null;
}

function toAdminRoomUnit(
  unit: RoomUnit,
  occupancyCode?: string,
  availability: UnitAvailability = "available"
): AdminRoomUnit {
  return {
    id: unit.id,
    code: unit.code,
    status: unit.status,
    availability,
    current_booking_code: occupancyCode ?? null
  };
}

async function getRoomOrThrow(roomId: string) {
  const room = await roomsRepository.findRoomById(roomId);
  if (!room) throw new AppError("ROOM_NOT_FOUND", "Data tipe kamar tidak ditemukan");
  return room;
}

async function getUnitOrThrow(roomId: string, unitId: string): Promise<RoomUnit> {
  const unit = await adminRoomUnitsRepository.findUnitById(unitId);
  if (!unit || unit.roomId !== roomId) throw new AppError("UNIT_NOT_FOUND", "Data unit kamar tidak ditemukan");
  return unit;
}

export async function listRoomUnits(roomId: string) {
  await getRoomOrThrow(roomId);
  const units = await roomUnitsRepository.findUnitsByRoomId(roomId);
  const occupancy = await getOccupancyMap(units.map((u) => u.id));

  return units.map((unit) => {
    const occ = occupancy.get(unit.id);
    return toAdminRoomUnit(unit, occ?.bookingCode, occ?.availability ?? "available");
  });
}

export async function createRoomUnit(roomId: string, input: CreateRoomUnitInput): Promise<AdminRoomUnit> {
  await getRoomOrThrow(roomId);

  if (await adminRoomUnitsRepository.findUnitByCode(roomId, input.code)) {
    throw new AppError("UNIT_CODE_ALREADY_EXISTS", "Kode unit sudah ada untuk tipe kamar ini");
  }

  const created = await adminRoomUnitsRepository.insertUnit({ roomId, code: input.code });
  return toAdminRoomUnit(created);
}

export async function updateRoomUnit(
  roomId: string,
  unitId: string,
  input: UpdateRoomUnitInput
): Promise<AdminRoomUnit> {
  await getRoomOrThrow(roomId);
  const unit = await getUnitOrThrow(roomId, unitId);

  if (input.code !== undefined && input.code !== unit.code) {
    const duplicate = await adminRoomUnitsRepository.findUnitByCode(roomId, input.code);
    if (duplicate && duplicate.id !== unit.id) {
      throw new AppError("UNIT_CODE_ALREADY_EXISTS", "Kode unit sudah ada untuk tipe kamar ini");
    }
  }

  if (input.status === "INACTIVE") {
    const occupancy = await getOccupancyMap([unit.id]);
    if (occupancy.has(unit.id)) {
      throw new AppError("UNIT_IN_USE", "Unit kamar sedang terisi dan tidak dapat dinonaktifkan");
    }
  }

  const values: Partial<RoomUnit> = {};
  if (input.code !== undefined) values.code = input.code;
  if (input.status !== undefined) values.status = input.status;

  if (Object.keys(values).length === 0) {
    const occ = (await getOccupancyMap([unit.id])).get(unit.id);
    return toAdminRoomUnit(unit, occ?.bookingCode, occ?.availability ?? "available");
  }

  const updated = await adminRoomUnitsRepository.updateUnit(unit.id, values);
  if (!updated) throw new AppError("UNIT_NOT_FOUND", "Data unit kamar tidak ditemukan");

  const occ = (await getOccupancyMap([updated.id])).get(updated.id);
  return toAdminRoomUnit(updated, occ?.bookingCode, occ?.availability ?? "available");
}

export async function deleteRoomUnit(roomId: string, unitId: string): Promise<null> {
  await getRoomOrThrow(roomId);
  const unit = await getUnitOrThrow(roomId, unitId);

  if (await adminRoomUnitsRepository.bookingExistsForUnit(unit.id)) {
    throw new AppError("UNIT_IN_USE", "Unit kamar memiliki riwayat pemesanan");
  }

  await adminRoomUnitsRepository.deleteUnit(unit.id);
  return null;
}
