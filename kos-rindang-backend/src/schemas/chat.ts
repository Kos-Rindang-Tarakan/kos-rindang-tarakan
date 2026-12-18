import z from "zod";

export const createChatBodySchema = z.object({
  session_id: z.string().min(1).optional(),
  booking_code: z.string().min(1).optional(),
  message: z.string().min(1)
});

export type CreateChatInput = z.infer<typeof createChatBodySchema>;
