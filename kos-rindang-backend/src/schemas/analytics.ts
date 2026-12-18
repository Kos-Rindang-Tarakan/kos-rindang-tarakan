import z from "zod";

export const analyticsForecastQuerySchema = z.object({
  months_ahead: z.coerce.number().int().min(1).max(6)
});

export type AnalyticsForecastQuery = z.infer<typeof analyticsForecastQuerySchema>;
