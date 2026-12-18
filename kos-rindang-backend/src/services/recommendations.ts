import config from "@/config";
import { createAiClient } from "@/lib/aiClient";
import * as addonsRepository from "@/repositories/addons";
import * as roomsRepository from "@/repositories/rooms";
import type { CreateRecommendationInput } from "@/schemas/recommendations";

export interface SuggestedAddon {
  id: string;
  name: string;
  price: number;
  pricing_unit: string;
}

export interface RecommendationItem {
  rank: number;
  room_id: string;
  room_name: string;
  monthly_price: number;
  available_stock: number;
  match_score: number;
  matched_facilities: string[];
  suggested_addons: SuggestedAddon[];
}

// Desired facilities are preference phrases ("WiFi lebih cepat"), not DB
// facility names ("WiFi gratis"), so matching is by significant-token
// overlap rather than exact string equality.
function significantTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length > 3)
  );
}

function sharesToken(text: string, tokens: Set<string>): boolean {
  return [...significantTokens(text)].some((token) => tokens.has(token));
}

export async function getRecommendations(input: CreateRecommendationInput) {
  const ai = await createAiClient(config.ai.baseUrl).recommend({
    occupation_category: input.occupation_category,
    gender: input.gender,
    main_reason: input.main_reason,
    desired_extra_facility: input.desired_extra_facility,
    age: input.age,
    distance_to_work_km: input.distance_to_work_km
  });

  const [stockRows, addonRows] = await Promise.all([
    roomsRepository.findRoomsWithStockCounts(),
    addonsRepository.findAllAddons()
  ]);
  const roomByName = new Map(stockRows.map((row) => [row.room.name, row]));

  const desiredTokens =
    input.desired_extra_facility === "Tidak ada" ? new Set<string>() : significantTokens(input.desired_extra_facility);

  const suggestedAddons: SuggestedAddon[] = addonRows
    .filter((addon) => sharesToken(addon.name, desiredTokens))
    .map((addon) => ({ id: addon.id, name: addon.name, price: addon.price, pricing_unit: addon.pricingUnit }));

  const recommendations: RecommendationItem[] = [];
  for (const typeName of ai.room_types) {
    const row = roomByName.get(typeName);
    if (!row) continue;

    recommendations.push({
      rank: recommendations.length + 1,
      room_id: row.room.id,
      room_name: row.room.name,
      monthly_price: row.room.monthlyPrice,
      available_stock: Math.max(row.activeUnits - row.occupiedUnitCount, 0),
      match_score: typeName === "Exclusive" ? (ai.probabilities.Exclusive ?? 0) : (ai.probabilities.Standar ?? 0),
      matched_facilities: row.room.facilities.filter((facility) => sharesToken(facility, desiredTokens)),
      suggested_addons: suggestedAddons
    });
  }

  return {
    recommendations,
    warnings: ai.warnings
  };
}
