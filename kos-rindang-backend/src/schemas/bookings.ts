import z from "zod";

import { bookingStatusEnum } from "@/db/schema/bookings";
import { getMakassarDateString } from "@/lib/date";
import { dailyAddonInputSchema } from "@/schemas/rooms";

export const createBookingBodySchema = z.object({
  room_id: z.string().min(1),
  unit_id: z.string().min(1),
  customer_name: z.string().min(1),
  customer_phone: z.string().min(8).max(20),
  occupation: z.string().min(1),
  check_in_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "check_in_date must be YYYY-MM-DD")
    .refine((value) => value >= getMakassarDateString(), { message: "check_in_date cannot be in the past" }),
  duration_months: z.number().int().min(1),
  addon_ids: z.array(z.string().min(1)).default([]),
  daily_addons: z.array(dailyAddonInputSchema).default([])
});

export const bookingCodeParamsSchema = z.object({
  booking_code: z.string().min(1)
});

export const adminListBookingsQuerySchema = z.object({
  status: z.enum(bookingStatusEnum.enumValues).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const bookingIdParamsSchema = z.object({
  id: z.string().min(1)
});

export const approveBookingBodySchema = z.object({
  admin_note: z.string().min(1).optional()
});

export const rejectBookingBodySchema = z.object({
  reason: z.string().min(1)
});

export type AdminListBookingsInput = z.infer<typeof adminListBookingsQuerySchema>;
export type ApproveBookingInput = z.infer<typeof approveBookingBodySchema>;
export type RejectBookingInput = z.infer<typeof rejectBookingBodySchema>;
export type CreateBookingInput = z.infer<typeof createBookingBodySchema>;
