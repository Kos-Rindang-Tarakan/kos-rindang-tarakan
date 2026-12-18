import axios, { type AxiosAdapter } from "axios";
import z from "zod";

import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import {
  aiChatResponseSchema,
  aiForecastResponseSchema,
  aiRecommendResponseSchema,
  aiSentimentResponseSchema,
  aiWhatsappChatResponseSchema,
  type AiChatResponse,
  type AiForecastResponse,
  type AiRecommendResponse,
  type AiSentimentResponse,
  type AiWhatsappChatResponse
} from "@/schemas/aiClient";

export const AI_TIMEOUT_MS = 30_000;

export interface WhatsappChatInput {
  message: string;
  information?: string;
}

export interface SentimentInput {
  review_text: string;
  booking_id?: string;
  booking_status?: string;
  room_type?: string;
}

export interface RecommendInput {
  occupation_category: string;
  gender: string;
  main_reason: string;
  desired_extra_facility: string;
  age: number;
  distance_to_work_km: number;
}

export interface ChatMessageInput {
  message: string;
  session_id: string;
  channel: "web";
  room_stock_snapshot: Record<string, number>;
  user_room_number?: string;
}

export interface ForecastInput {
  months_ahead: number;
  date: string;
}

export interface AiClient {
  chat: (payload: ChatMessageInput) => Promise<AiChatResponse>;
  recommend: (payload: RecommendInput) => Promise<AiRecommendResponse>;
  sentiment: (payload: SentimentInput) => Promise<AiSentimentResponse>;
  whatsappChat: (payload: WhatsappChatInput) => Promise<AiWhatsappChatResponse>;
  forecast: (payload: ForecastInput) => Promise<AiForecastResponse>;
}

function parseAiPayload<T>(schema: z.ZodType<T>, data: unknown, label: string): T {
  const parsed = schema.safeParse(data);

  if (!parsed.success) {
    logger.error(`AI ${label} returned invalid payload`, parsed.error);
    throw new AppError("DS_SERVICE_UNAVAILABLE", "AI service is unavailable");
  }

  return parsed.data;
}

// Factory only (no module-level singleton): the service reads config and
// passes baseUrl in, so this module stays config-free and unit-testable.
export function createAiClient(baseUrl: string, adapter?: AxiosAdapter): AiClient {
  const http = axios.create({
    baseURL: baseUrl.replace(/\/+$/, ""),
    timeout: AI_TIMEOUT_MS,
    headers: { "Content-Type": "application/json" },
    ...(adapter ? { adapter } : {})
  });

  // One place converts every transport failure (network, timeout, non-2xx)
  // into our 502 contract; upstream details are logged, never leaked.
  http.interceptors.response.use(undefined, (error) => {
    logger.error("AI service request failed", error);
    return Promise.reject(new AppError("DS_SERVICE_UNAVAILABLE", "AI service is unavailable"));
  });

  return {
    chat: async (payload) => {
      const { data } = await http.post("/api/v1/ai/chat", payload);
      return parseAiPayload(aiChatResponseSchema, data, "chat");
    },
    recommend: async (payload) => {
      const { data } = await http.post("/api/v1/ai/recommend", payload);
      return parseAiPayload(aiRecommendResponseSchema, data, "recommend");
    },
    sentiment: async (payload) => {
      const { data } = await http.post("/api/v1/ai/sentiment", payload);
      return parseAiPayload(aiSentimentResponseSchema, data, "sentiment");
    },
    whatsappChat: async (payload) => {
      const { data } = await http.post("/api/v1/ai/chat/whatsapp", payload);
      return parseAiPayload(aiWhatsappChatResponseSchema, data, "whatsapp chat");
    },
    forecast: async (payload) => {
      const { data } = await http.post("/api/v1/ai/forecast", payload);
      return parseAiPayload(aiForecastResponseSchema, data, "forecast");
    }
  };
}
