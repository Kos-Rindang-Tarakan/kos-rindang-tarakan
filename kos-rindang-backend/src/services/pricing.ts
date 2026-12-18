import type { Addon } from "@/db/schema/addons";
import { AppError } from "@/lib/errors";

export interface DailyAddonSelection {
  addon: Addon;
  estimatedDays: number;
  quantity: number;
}

export interface CalculatePricingParams {
  roomMonthlyPrice: number;
  durationMonths: number;
  monthlyAddons: Addon[];
  dailyAddons: DailyAddonSelection[];
}

export interface PriceLine {
  addonId: string;
  name: string;
  pricingUnit: "MONTH" | "DAY";
  unitPrice: number;
  quantity: number;
  billedPeriods: number;
  amount: number;
}

export interface PricingResult {
  lines: PriceLine[];
  monthlySubtotal: number;
  dailyAddonsSubtotal: number;
  grandTotal: number;
  breakdown: Array<{ label: string; amount: number }>;
}

export interface ResolvedAddonSelections {
  monthlyAddons: Addon[];
  dailyAddons: DailyAddonSelection[];
}

export interface DailyAddonLineInput {
  addonId: string;
  estimatedDays: number;
  quantity: number;
}

function getAddonOrThrow(addonById: Map<string, Addon>, id: string): Addon {
  const addon = addonById.get(id);

  if (!addon) {
    throw new AppError("ADDON_NOT_FOUND", `Addon not found: ${id}`);
  }

  return addon;
}

export function calculatePricing(params: CalculatePricingParams): PricingResult {
  const { roomMonthlyPrice, durationMonths, monthlyAddons, dailyAddons } = params;

  if (durationMonths < 1) {
    throw new AppError("VALIDATION_ERROR", "Validation failed", [
      { field: "duration_months", issue: "Duration must be at least 1 month" }
    ]);
  }

  for (const addon of monthlyAddons) {
    if (addon.pricingUnit !== "MONTH") {
      throw new AppError("VALIDATION_ERROR", `Addon ${addon.name} is billed daily; send it via daily_addons`, [
        { field: "addon_ids", issue: `Addon ${addon.name} is billed daily; send it via daily_addons` }
      ]);
    }
  }

  for (const { addon } of dailyAddons) {
    if (addon.pricingUnit !== "DAY") {
      throw new AppError("VALIDATION_ERROR", `Addon ${addon.name} is billed monthly; send it via addon_ids`, [
        { field: "daily_addons", issue: `Addon ${addon.name} is billed monthly; send it via addon_ids` }
      ]);
    }
  }

  const monthlyLines: PriceLine[] = monthlyAddons.map((addon) => ({
    addonId: addon.id,
    name: addon.name,
    pricingUnit: "MONTH",
    unitPrice: addon.price,
    quantity: 1,
    billedPeriods: durationMonths,
    amount: addon.price * durationMonths
  }));

  const dailyLines: PriceLine[] = dailyAddons.map(({ addon, estimatedDays, quantity }) => ({
    addonId: addon.id,
    name: addon.name,
    pricingUnit: "DAY",
    unitPrice: addon.price,
    quantity,
    billedPeriods: estimatedDays,
    amount: addon.price * quantity * estimatedDays
  }));

  const roomAmount = roomMonthlyPrice * durationMonths;
  const monthlySubtotal = roomAmount + monthlyLines.reduce((sum, line) => sum + line.amount, 0);
  const dailyAddonsSubtotal = dailyLines.reduce((sum, line) => sum + line.amount, 0);

  return {
    lines: [...monthlyLines, ...dailyLines],
    monthlySubtotal,
    dailyAddonsSubtotal,
    grandTotal: monthlySubtotal + dailyAddonsSubtotal,
    breakdown: [
      { label: `Sewa Kamar (${durationMonths} bulan)`, amount: roomAmount },
      ...monthlyLines.map((line) => ({ label: `${line.name} (${durationMonths} bulan)`, amount: line.amount })),
      ...dailyLines.map((line) => ({
        label: `${line.name} (estimasi ${line.billedPeriods} hari)`,
        amount: line.amount
      }))
    ]
  };
}

// Shared by the room calculator and booking creation: dedupe monthly ids,
// merge repeated daily lines (conflicting estimated_days is an error).
export function resolveAddonSelections(params: {
  addonById: Map<string, Addon>;
  monthlyAddonIds: string[];
  dailyAddons: DailyAddonLineInput[];
}): ResolvedAddonSelections {
  const { addonById, monthlyAddonIds, dailyAddons } = params;

  const monthlyAddons = [...new Set(monthlyAddonIds)].map((id) => getAddonOrThrow(addonById, id));

  const mergedDaily = new Map<string, DailyAddonSelection>();
  for (const line of dailyAddons) {
    const addon = getAddonOrThrow(addonById, line.addonId);
    const existing = mergedDaily.get(line.addonId);

    if (existing) {
      if (existing.estimatedDays !== line.estimatedDays) {
        throw new AppError("VALIDATION_ERROR", "Validation failed", [
          { field: "daily_addons", issue: `Conflicting estimated_days for addon ${addon.name}` }
        ]);
      }

      existing.quantity += line.quantity;
      continue;
    }

    mergedDaily.set(line.addonId, {
      addon,
      estimatedDays: line.estimatedDays,
      quantity: line.quantity
    });
  }

  return { monthlyAddons, dailyAddons: [...mergedDaily.values()] };
}
