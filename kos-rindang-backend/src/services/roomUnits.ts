import { AppError } from "@/lib/errors";
import * as roomsRepository from "@/repositories/rooms";
import * as roomUnitsRepository from "@/repositories/roomUnits";

export type UnitAvailability = "available" | "occupied" | "soft_held";

export interface Occupancy {
  bookingCode: string;
  availability: Exclude<UnitAvailability, "available">;
}

export interface PublicRoomUnit {
  id: string;
  code: string;
  availability: UnitAvailability;
}

// First active booking per unit wins (repo orders newest first).
export async function getOccupancyMap(unitIds: string[], now = new Date()): Promise<Map<string, Occupancy>> {
  const rows = await roomUnitsRepository.findActiveBookingsByUnitIds(unitIds, now);
  const map = new Map<string, Occupancy>();

  for (const row of rows) {
    if (!row.unitId || map.has(row.unitId)) continue;
    map.set(row.unitId, {
      bookingCode: row.bookingCode,
      availability: row.status === "APPROVED" ? "occupied" : "soft_held"
    });
  }

  return map;
}

export async function listRoomUnits(roomId: string): Promise<{ room_id: string; units: PublicRoomUnit[] }> {
  const room = await roomsRepository.findRoomById(roomId);

  if (!room) {
    throw new AppError("ROOM_NOT_FOUND", "Data tipe kamar tidak ditemukan");
  }

  const units = await roomUnitsRepository.findUnitsByRoomId(roomId, "ACTIVE");
  const occupancy = await getOccupancyMap(units.map((u) => u.id));

  return {
    room_id: room.id,
    units: units.map((unit) => ({
      id: unit.id,
      code: unit.code,
      availability: occupancy.get(unit.id)?.availability ?? "available"
    }))
  };
}
