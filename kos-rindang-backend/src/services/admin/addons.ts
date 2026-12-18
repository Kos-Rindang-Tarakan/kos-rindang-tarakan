import { db } from "@/db";
import type { Addon, NewAddon } from "@/db/schema/addons";
import { AppError } from "@/lib/errors";
import * as addonsRepository from "@/repositories/addons";
import * as adminAddonsRepository from "@/repositories/admin/addons";
import type { CreateAddonInput, UpdateAddonInput } from "@/schemas/addons";

export interface AdminAddon {
  id: string;
  name: string;
  price: number;
  pricing_unit: Addon["pricingUnit"];
}

function toAdminAddon(addon: Addon): AdminAddon {
  return {
    id: addon.id,
    name: addon.name,
    price: addon.price,
    pricing_unit: addon.pricingUnit
  };
}

export async function createAddon(input: CreateAddonInput): Promise<AdminAddon> {
  const existing = await adminAddonsRepository.findAddonByName(db, input.name);

  if (existing) {
    throw new AppError("ADDON_NAME_ALREADY_EXISTS", "Nama fasilitas tambahan sudah ada");
  }

  const created = await adminAddonsRepository.insertAddon(db, {
    name: input.name,
    price: input.price,
    pricingUnit: input.pricing_unit
  });

  return toAdminAddon(created);
}

export async function updateAddon(addonId: string, input: UpdateAddonInput): Promise<AdminAddon> {
  const existingRows = await addonsRepository.findAddonsByIds([addonId]);
  const existing = existingRows[0];

  if (!existing) {
    throw new AppError("ADDON_NOT_FOUND", "Data fasilitas tambahan tidak ditemukan");
  }

  if (input.name !== undefined && input.name !== existing.name) {
    const duplicate = await adminAddonsRepository.findAddonByName(db, input.name);

    if (duplicate && duplicate.id !== existing.id) {
      throw new AppError("ADDON_NAME_ALREADY_EXISTS", "Nama fasilitas tambahan sudah ada");
    }
  }

  const values: Partial<NewAddon> = {};
  if (input.name !== undefined) values.name = input.name;
  if (input.price !== undefined) values.price = input.price;
  if (input.pricing_unit !== undefined) values.pricingUnit = input.pricing_unit;

  if (Object.keys(values).length === 0) {
    return toAdminAddon(existing);
  }

  const updated = await adminAddonsRepository.updateAddon(db, addonId, values);

  if (!updated) {
    throw new AppError("ADDON_NOT_FOUND", "Data fasilitas tambahan tidak ditemukan");
  }

  return toAdminAddon(updated);
}

export async function deleteAddon(addonId: string): Promise<null> {
  const existingRows = await addonsRepository.findAddonsByIds([addonId]);

  if (!existingRows[0]) {
    throw new AppError("ADDON_NOT_FOUND", "Data fasilitas tambahan tidak ditemukan");
  }

  if (await adminAddonsRepository.bookingAddonExistsForAddon(db, addonId)) {
    throw new AppError("ADDON_IN_USE", "Fasilitas tambahan masih digunakan pada pemesanan");
  }

  await adminAddonsRepository.deleteAddon(db, addonId);

  return null;
}
