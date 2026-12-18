import { describe, expect, test } from "bun:test";

import type { Addon } from "@/db/schema/addons";
import { AppError } from "@/lib/errors";
import { calculatePricing, resolveAddonSelections } from "@/services/pricing";

function makeAddon(overrides: Partial<Addon> = {}): Addon {
  return {
    id: "addon-1",
    name: "Test Addon",
    price: 100000,
    pricingUnit: "MONTH",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

describe("calculatePricing", () => {
  test("mixes monthly and daily addons", () => {
    const laundry = makeAddon({ id: "a-laundry", name: "Laundry", price: 150000 });
    const extraBed = makeAddon({ id: "a-bed", name: "Extra Bed", price: 20000, pricingUnit: "DAY" });

    const result = calculatePricing({
      roomMonthlyPrice: 1250000,
      durationMonths: 3,
      monthlyAddons: [laundry],
      dailyAddons: [{ addon: extraBed, estimatedDays: 2, quantity: 2 }]
    });

    expect(result.monthlySubtotal).toBe(4200000);
    expect(result.dailyAddonsSubtotal).toBe(80000);
    expect(result.grandTotal).toBe(4280000);
    expect(result.breakdown).toEqual([
      { label: "Sewa Kamar (3 bulan)", amount: 3750000 },
      { label: "Laundry (3 bulan)", amount: 450000 },
      { label: "Extra Bed (estimasi 2 hari)", amount: 80000 }
    ]);
  });

  test("rejects a daily addon sent as monthly", () => {
    const extraBed = makeAddon({ pricingUnit: "DAY" });

    expect(() =>
      calculatePricing({
        roomMonthlyPrice: 750000,
        durationMonths: 1,
        monthlyAddons: [extraBed],
        dailyAddons: []
      })
    ).toThrow("billed daily");
  });

  test("rejects a monthly addon sent as daily", () => {
    const laundry = makeAddon({ pricingUnit: "MONTH" });

    expect(() =>
      calculatePricing({
        roomMonthlyPrice: 750000,
        durationMonths: 1,
        monthlyAddons: [],
        dailyAddons: [{ addon: laundry, estimatedDays: 2, quantity: 1 }]
      })
    ).toThrow("billed monthly");
  });
});

describe("resolveAddonSelections", () => {
  test("dedupes monthly ids and merges repeated daily lines", () => {
    const laundry = makeAddon({ id: "a-laundry", name: "Laundry" });
    const extraBed = makeAddon({ id: "a-bed", name: "Extra Bed", pricingUnit: "DAY" });
    const addonById = new Map([
      [laundry.id, laundry],
      [extraBed.id, extraBed]
    ]);

    const result = resolveAddonSelections({
      addonById,
      monthlyAddonIds: ["a-laundry", "a-laundry"],
      dailyAddons: [
        { addonId: "a-bed", estimatedDays: 2, quantity: 1 },
        { addonId: "a-bed", estimatedDays: 2, quantity: 2 }
      ]
    });

    expect(result.monthlyAddons).toEqual([laundry]);
    expect(result.dailyAddons).toEqual([{ addon: extraBed, estimatedDays: 2, quantity: 3 }]);
  });

  test("rejects conflicting estimated_days and unknown addons", () => {
    const extraBed = makeAddon({ id: "a-bed", pricingUnit: "DAY" });
    const addonById = new Map([[extraBed.id, extraBed]]);

    let caught: unknown;
    try {
      resolveAddonSelections({
        addonById,
        monthlyAddonIds: [],
        dailyAddons: [
          { addonId: "a-bed", estimatedDays: 2, quantity: 1 },
          { addonId: "a-bed", estimatedDays: 5, quantity: 1 }
        ]
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AppError);
    expect((caught as AppError).details).toEqual([
      { field: "daily_addons", issue: "Conflicting estimated_days for addon Test Addon" }
    ]);

    expect(() => resolveAddonSelections({ addonById, monthlyAddonIds: ["missing"], dailyAddons: [] })).toThrow(
      "Addon not found: missing"
    );
  });
});
