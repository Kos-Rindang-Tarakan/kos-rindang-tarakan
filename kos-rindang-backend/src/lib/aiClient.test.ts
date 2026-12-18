import { describe, expect, test } from "bun:test";

import type { AxiosAdapter, AxiosResponse } from "axios";

import {
  createAiClient,
  type ForecastInput,
  type RecommendInput,
  type SentimentInput,
  type WhatsappChatInput
} from "@/lib/aiClient";

const payload = {
  message: "kamar deluxe kosong?",
  session_id: "sess-1",
  channel: "web" as const,
  room_stock_snapshot: { Deluxe: 2 }
};

function adapterReturning(data: unknown): AxiosAdapter {
  return async (config) => ({ data, status: 200, statusText: "OK", headers: {}, config }) as AxiosResponse;
}

describe("createAiClient.chat", () => {
  test("returns the validated AI response", async () => {
    const client = createAiClient(
      "http://ai.test",
      adapterReturning({
        session_id: "sess-1",
        channel: "web",
        intent: "tanya_info_kamar",
        confidence: 0.98,
        action: "rag_reply",
        reply: "Deluxe masih ada 2 unit kosong.",
        llm_provider: "agnes_ai_api",
        retrieved_doc_ids: [],
        escalate_to_admin: false,
        latency_ms: 120.5
      })
    );

    const result = await client.chat(payload);
    expect(result.reply).toContain("Deluxe");
    expect(result.escalate_to_admin).toBe(false);
  });

  test("maps transport failures to DS_SERVICE_UNAVAILABLE", async () => {
    const failingAdapter: AxiosAdapter = async () => {
      throw new Error("connect ECONNREFUSED");
    };
    const client = createAiClient("http://ai.test", failingAdapter);

    expect(client.chat(payload)).rejects.toThrow("AI service is unavailable");
  });

  test("maps garbage payloads to DS_SERVICE_UNAVAILABLE", async () => {
    const client = createAiClient("http://ai.test", adapterReturning({ nope: true }));

    expect(client.chat(payload)).rejects.toThrow("AI service is unavailable");
  });
});

describe("createAiClient.recommend", () => {
  const recommendPayload: RecommendInput = {
    occupation_category: "Pekerja kantoran",
    gender: "Perempuan",
    main_reason: "Lokasi dekat tempat kerja",
    desired_extra_facility: "WiFi lebih cepat",
    age: 45,
    distance_to_work_km: 50
  };

  test("returns the validated AI response", async () => {
    const client = createAiClient(
      "http://ai.test",
      adapterReturning({
        recommended_type: "Standar",
        room_types: ["Ekonomi", "Deluxe"],
        probabilities: { Exclusive: 0.0671, Standar: 0.9329 },
        warnings: ["Usia 45 di luar rentang data latih (21-40), hasil kurang dapat diandalkan."],
        note: "Prototipe berbasis data sintetik.",
        latency_ms: 4.8
      })
    );

    const result = await client.recommend(recommendPayload);
    expect(result.room_types).toEqual(["Ekonomi", "Deluxe"]);
    expect(result.probabilities.Standar).toBe(0.9329);
    expect(result.warnings).toHaveLength(1);
  });

  test("maps transport failures to DS_SERVICE_UNAVAILABLE", async () => {
    const failingAdapter: AxiosAdapter = async () => {
      throw new Error("connect ECONNREFUSED");
    };
    const client = createAiClient("http://ai.test", failingAdapter);

    expect(client.recommend(recommendPayload)).rejects.toThrow("AI service is unavailable");
  });
});

describe("createAiClient.sentiment", () => {
  const sentimentPayload: SentimentInput = {
    review_text: "Kamar Deluxe bersih, AC dingin banget, WiFi lancar buat WFH, dan admin ramah.",
    booking_id: "KRT-20261205-009",
    booking_status: "Completed",
    room_type: "Deluxe"
  };

  test("returns the validated AI response", async () => {
    const client = createAiClient(
      "http://ai.test",
      adapterReturning({
        booking_id: "KRT-20261205-009",
        room_type: "Deluxe",
        sentiment: "Positif",
        label_id: 1,
        confidence: 0.9743,
        scores: { Negatif: 0.0257, Positif: 0.9743 },
        model: "linearsvc",
        latency_ms: 9.76
      })
    );

    const result = await client.sentiment(sentimentPayload);
    expect(result.sentiment).toBe("Positif");
    expect(result.confidence).toBe(0.9743);
  });

  test("maps transport failures to DS_SERVICE_UNAVAILABLE", async () => {
    const failingAdapter: AxiosAdapter = async () => {
      throw new Error("connect ECONNREFUSED");
    };
    const client = createAiClient("http://ai.test", failingAdapter);

    expect(client.sentiment(sentimentPayload)).rejects.toThrow("AI service is unavailable");
  });
});

describe("createAiClient.whatsappChat", () => {
  const waPayload: WhatsappChatInput = {
    message: "Stok kamar yang kosong ada berapa?",
    information: '{"available_rooms":5}'
  };

  test("returns the validated AI response", async () => {
    const client = createAiClient(
      "http://ai.test",
      adapterReturning({
        reply: "Stok kosong total *5 unit*.",
        llm_provider: "agnes_ai_api",
        retrieved_doc_ids: ["ADM-ROOM-TP003"],
        latency_ms: 6548.29
      })
    );

    const result = await client.whatsappChat(waPayload);
    expect(result.reply).toContain("5 unit");
    expect(result.llm_provider).toBe("agnes_ai_api");
  });

  test("maps transport failures to DS_SERVICE_UNAVAILABLE", async () => {
    const failingAdapter: AxiosAdapter = async () => {
      throw new Error("connect ECONNREFUSED");
    };
    const client = createAiClient("http://ai.test", failingAdapter);

    expect(client.whatsappChat(waPayload)).rejects.toThrow("AI service is unavailable");
  });
});

describe("createAiClient.forecast", () => {
  const forecastPayload: ForecastInput = { months_ahead: 3, date: "2026-12-14" };

  test("returns the validated AI response", async () => {
    const client = createAiClient(
      "http://ai.test",
      adapterReturning({
        total_rooms: 46,
        historical: [
          { month: "2026-10", occupancy_rate: 87.0 },
          { month: "2026-11", occupancy_rate: 87.0 }
        ],
        forecast: [{ month: "2027-01", predicted_occupancy_rate: 70.3, lower_bound: 69.2, upper_bound: 71.4 }],
        warnings: [],
        latency_ms: 0.11
      })
    );

    const result = await client.forecast(forecastPayload);
    expect(result.total_rooms).toBe(46);
    expect(result.forecast[0]?.predicted_occupancy_rate).toBe(70.3);
    expect(result.warnings).toEqual([]);
  });

  test("maps transport failures to DS_SERVICE_UNAVAILABLE", async () => {
    const failingAdapter: AxiosAdapter = async () => {
      throw new Error("connect ECONNREFUSED");
    };
    const client = createAiClient("http://ai.test", failingAdapter);

    expect(client.forecast(forecastPayload)).rejects.toThrow("AI service is unavailable");
  });
});
