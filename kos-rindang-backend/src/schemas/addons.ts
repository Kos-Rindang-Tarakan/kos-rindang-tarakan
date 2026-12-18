import z from "zod";

import { addonPricingUnitEnum } from "@/db/schema/addons";

export const addonIdParamsSchema = z.object({
  id: z.string().min(1)
});

export const createAddonBodySchema = z.object({
  name: z.string().min(1),
  price: z.number().int().min(1),
  pricing_unit: z.enum(addonPricingUnitEnum.enumValues).default("MONTH")
});

export const updateAddonBodySchema = z.object({
  name: z.string().min(1).optional(),
  price: z.number().int().min(1).optional(),
  pricing_unit: z.enum(addonPricingUnitEnum.enumValues).optional()
});

export type CreateAddonInput = z.infer<typeof createAddonBodySchema>;
export type UpdateAddonInput = z.infer<typeof updateAddonBodySchema>;
