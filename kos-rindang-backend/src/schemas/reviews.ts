import z from "zod";

export const createReviewBodySchema = z.object({
  booking_code: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(1)
});

export type CreateReviewInput = z.infer<typeof createReviewBodySchema>;
