import type { AddonPricingUnit } from "@/db/schema/addons";
import * as addonsRepository from "@/repositories/addons";

export interface AddonSummary {
  id: string;
  name: string;
  price: number;
  pricing_unit: AddonPricingUnit;
}

export async function listAddons(): Promise<AddonSummary[]> {
  const rows = await addonsRepository.findAllAddons();

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    price: row.price,
    pricing_unit: row.pricingUnit
  }));
}
