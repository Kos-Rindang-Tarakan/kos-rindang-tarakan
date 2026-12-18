import z from "zod";

export const listRoomsQuerySchema = z.object({
  available_only: z.enum(["true", "false"]).optional(),
  max_price: z.coerce.number().int().positive().optional()
});

export const roomIdParamsSchema = z.object({
  id: z.string().min(1)
});

export const compareRoomsQuerySchema = z.object({
  ids: z
    .string()
    .min(1)
    .transform((value) =>
      value
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    )
    .pipe(
      z
        .array(z.string().min(1))
        .min(2, "At least 2 room ids are required")
        .max(3, "At most 3 room ids are allowed")
        .refine((ids) => new Set(ids).size === ids.length, { message: "Room ids must be unique" })
    )
});

export const dailyAddonInputSchema = z.object({
  addon_id: z.string().min(1),
  estimated_days: z.number().int().min(1),
  quantity: z.number().int().min(1).default(1)
});

export const calculateBodySchema = z.object({
  room_id: z.string().min(1),
  duration_months: z.number().int().min(1),
  addon_ids: z.array(z.string().min(1)).default([]),
  daily_addons: z.array(dailyAddonInputSchema).default([])
});

export const createRoomBodySchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  monthly_price: z.number().int().positive(),
  facilities: z.array(z.string()).default([]),
  thumbnail_key: z.string().nullable().optional(),
  gallery_keys: z.array(z.string()).default([])
});

// No defaults here: patch writes only fields the client actually sent.
export const updateRoomBodySchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  monthly_price: z.number().int().positive().optional(),
  facilities: z.array(z.string()).optional(),
  thumbnail_key: z.string().nullable().optional(),
  gallery_keys: z.array(z.string()).optional()
});

export type CreateRoomInput = z.infer<typeof createRoomBodySchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomBodySchema>;
export type ListRoomsInput = z.infer<typeof listRoomsQuerySchema>;
export type CompareRoomsInput = z.infer<typeof compareRoomsQuerySchema>;
export type DailyAddonInput = z.infer<typeof dailyAddonInputSchema>;
export type CalculateInput = z.infer<typeof calculateBodySchema>;
