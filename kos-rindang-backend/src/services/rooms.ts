import type { Room } from "@/db/schema/rooms";
import { AppError } from "@/lib/errors";
import * as addonsRepository from "@/repositories/addons";
import * as roomsRepository from "@/repositories/rooms";
import type { CalculateInput, CompareRoomsInput, ListRoomsInput } from "@/schemas/rooms";
import { calculatePricing, resolveAddonSelections } from "@/services/pricing";

export interface RoomListItem {
  id: string;
  name: string;
  monthly_price: number;
  total_units: number;
  available_stock: number;
  soft_held_units: number;
  facilities: string[];
  thumbnail_key: string | null;
}

export interface RoomDetail extends RoomListItem {
  description: string | null;
  gallery_keys: string[];
}

export interface CompareRoom {
  id: string;
  name: string;
  monthly_price: number;
  available_stock: number;
  feature_matrix: Record<string, boolean>;
}

export interface CompareResult {
  compared_count: number;
  all_features: string[];
  rooms: CompareRoom[];
}

interface StockedRoom {
  room: Room;
  availableStock: number;
  softHeldUnits: number;
  totalUnits: number;
}

async function fetchStockedRooms(): Promise<StockedRoom[]> {
  const rows = await roomsRepository.findRoomsWithStockCounts();

  return rows.map((row) => ({
    room: row.room,
    totalUnits: row.totalUnits,
    softHeldUnits: row.softHeldUnitCount,
    availableStock: Math.max(row.activeUnits - row.occupiedUnitCount, 0)
  }));
}

function toListItem(stocked: StockedRoom): RoomListItem {
  return {
    id: stocked.room.id,
    name: stocked.room.name,
    monthly_price: stocked.room.monthlyPrice,
    total_units: stocked.totalUnits,
    available_stock: stocked.availableStock,
    soft_held_units: stocked.softHeldUnits,
    facilities: stocked.room.facilities,
    thumbnail_key: stocked.room.thumbnailKey
  };
}

export async function listRooms(input: ListRoomsInput): Promise<RoomListItem[]> {
  let stocked = await fetchStockedRooms();

  const maxPrice = input.max_price;
  if (maxPrice !== undefined) {
    stocked = stocked.filter((entry) => entry.room.monthlyPrice <= maxPrice);
  }

  if (input.available_only === "true") {
    stocked = stocked.filter((entry) => entry.availableStock > 0);
  }

  return stocked.map(toListItem);
}

export async function getRoom(roomId: string): Promise<RoomDetail> {
  const stocked = (await fetchStockedRooms()).find((entry) => entry.room.id === roomId);

  if (!stocked) {
    throw new AppError("ROOM_NOT_FOUND", "Room not found");
  }

  return {
    ...toListItem(stocked),
    description: stocked.room.description,
    gallery_keys: stocked.room.galleryKeys
  };
}

export async function compareRooms(input: CompareRoomsInput): Promise<CompareResult> {
  const available = await fetchStockedRooms();
  const stockedById = new Map(available.map((entry) => [entry.room.id, entry]));

  const selected = input.ids.map((id) => {
    const entry = stockedById.get(id);

    if (!entry) {
      throw new AppError("ROOM_NOT_FOUND", `Room not found: ${id}`);
    }

    return entry;
  });

  const allFeatures: string[] = [];
  for (const entry of selected) {
    for (const facility of entry.room.facilities) {
      if (!allFeatures.includes(facility)) allFeatures.push(facility);
    }
  }

  return {
    compared_count: selected.length,
    all_features: allFeatures,
    rooms: selected.map((entry) => ({
      id: entry.room.id,
      name: entry.room.name,
      monthly_price: entry.room.monthlyPrice,
      available_stock: entry.availableStock,
      feature_matrix: Object.fromEntries(
        allFeatures.map((feature) => [feature, entry.room.facilities.includes(feature)])
      )
    }))
  };
}

export async function calculateEstimate(input: CalculateInput) {
  const room = await roomsRepository.findRoomById(input.room_id);

  if (!room) {
    throw new AppError("ROOM_NOT_FOUND", "Room not found");
  }

  const monthlyIds = [...new Set(input.addon_ids)];
  const allIds = [...new Set([...monthlyIds, ...input.daily_addons.map((line) => line.addon_id)])];
  const addonRows = await addonsRepository.findAddonsByIds(allIds);
  const addonById = new Map(addonRows.map((addon) => [addon.id, addon]));

  const { monthlyAddons, dailyAddons } = resolveAddonSelections({
    addonById,
    monthlyAddonIds: monthlyIds,
    dailyAddons: input.daily_addons.map((line) => ({
      addonId: line.addon_id,
      estimatedDays: line.estimated_days,
      quantity: line.quantity
    }))
  });

  const pricing = calculatePricing({
    roomMonthlyPrice: room.monthlyPrice,
    durationMonths: input.duration_months,
    monthlyAddons,
    dailyAddons
  });

  return {
    room: {
      id: room.id,
      name: room.name,
      monthly_price: room.monthlyPrice
    },
    addons: monthlyAddons.map((addon) => ({
      id: addon.id,
      name: addon.name,
      price: addon.price,
      pricing_unit: addon.pricingUnit
    })),
    daily_addons: pricing.lines
      .filter((line) => line.pricingUnit === "DAY")
      .map((line) => ({
        id: line.addonId,
        name: line.name,
        price: line.unitPrice,
        pricing_unit: line.pricingUnit,
        estimated_days: line.billedPeriods,
        quantity: line.quantity,
        subtotal: line.amount
      })),
    duration_months: input.duration_months,
    monthly_subtotal: pricing.monthlySubtotal,
    daily_addons_subtotal: pricing.dailyAddonsSubtotal,
    grand_total: pricing.grandTotal,
    breakdown: pricing.breakdown
  };
}
