import z from "zod";

export type LlmProvider = "agnes_ai_api" | "instabox_local_llm" | "rule_guardrail" | "cache" | "graceful_fallback";

export const aiChatResponseSchema = z.object({
  session_id: z.string().nullable().optional(),
  intent: z.string(),
  action: z.enum(["rag_reply", "escalate_ticket", "reject_ooc"]).optional(),
  reply: z.string(),
  // Deliberately z.string(), not the LlmProvider enum: a new provider
  // upstream must not turn usable replies into 502s.
  llm_provider: z.string(),
  escalate_to_admin: z.boolean().default(false),
  ticket_payload: z
    .object({
      priority: z.string().nullable().optional(),
      category: z.string().nullable().optional(),
      room_number: z.string().nullable().optional(),
      summary: z.string().nullable().optional()
    })
    .nullable()
    .optional()
});

export const aiRecommendResponseSchema = z.object({
  // Deliberately z.string(), not the Literal["Exclusive", "Standar"]:
  // only room_types drives our mapping, so a new class upstream must
  // not turn usable recommendations into 502s.
  recommended_type: z.string(),
  room_types: z.array(z.string()),
  probabilities: z.record(z.string(), z.number()),
  warnings: z.array(z.string()).default([]),
  latency_ms: z.number().optional()
});

export const aiSentimentResponseSchema = z.object({
  booking_id: z.string().nullable().optional(),
  room_type: z.string().nullable().optional(),
  sentiment: z.enum(["Positif", "Negatif"]),
  label_id: z.number().optional(),
  confidence: z.number(),
  scores: z.record(z.string(), z.number()).optional(),
  model: z.string().optional(),
  latency_ms: z.number().optional()
});

export const aiWhatsappChatResponseSchema = z.object({
  reply: z.string(),
  llm_provider: z.string(),
  retrieved_doc_ids: z.array(z.string()).default([]),
  latency_ms: z.number().optional()
});

export const aiForecastResponseSchema = z.object({
  total_rooms: z.number().int(),
  historical: z.array(
    z.object({
      month: z.string(),
      occupancy_rate: z.number()
    })
  ),
  forecast: z.array(
    z.object({
      month: z.string(),
      predicted_occupancy_rate: z.number(),
      lower_bound: z.number(),
      upper_bound: z.number()
    })
  ),
  warnings: z.array(z.string()).default([]),
  latency_ms: z.number().optional()
});

export type AiForecastResponse = z.infer<typeof aiForecastResponseSchema>;
export type AiWhatsappChatResponse = z.infer<typeof aiWhatsappChatResponseSchema>;
export type AiRecommendResponse = z.infer<typeof aiRecommendResponseSchema>;
export type AiChatResponse = z.infer<typeof aiChatResponseSchema>;
export type AiSentimentResponse = z.infer<typeof aiSentimentResponseSchema>;
