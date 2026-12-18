import z from "zod";

export const ticketIdParamsSchema = z.object({
  id: z.string().min(1)
});
