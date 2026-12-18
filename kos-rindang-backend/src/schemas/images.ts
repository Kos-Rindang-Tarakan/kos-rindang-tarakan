import z from "zod";

export const presignRoomImageBodySchema = z.object({
  room_id: z.string().min(1).optional()
});

export type PresignRoomImageInput = z.infer<typeof presignRoomImageBodySchema>;
