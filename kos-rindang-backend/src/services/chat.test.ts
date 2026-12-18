import { beforeEach, describe, expect, mock, test } from "bun:test";

import { AppError } from "@/lib/errors";

interface CapturedMessage {
  role: string;
  content: string;
}

const state = {
  aiCalls: [] as Array<Record<string, unknown>>,
  insertedMessages: [] as CapturedMessage[],
  insertedTickets: [] as Array<Record<string, unknown>>,
  sessions: new Map<string, { id: string; userRoomNumber: string | null }>(),
  bookingFound: null as { booking: { status: string }; unitCode: string | null } | null,
  failAi: false,
  escalate: false
};

function resetState(): void {
  state.aiCalls.length = 0;
  state.insertedMessages.length = 0;
  state.insertedTickets.length = 0;
  state.sessions.clear();
  state.bookingFound = null;
  state.failAi = false;
  state.escalate = false;
}

// Mock factories use promise-returning functions (not async arrows):
// oxlint no-floating-promises flags bare async mock methods.
void mock.module("@/db", () => ({
  db: {
    transaction: (cb: (tx: unknown) => Promise<unknown>) => cb({})
  },
  pool: {}
}));

void mock.module("@/lib/aiClient", () => ({
  createAiClient: () => ({
    chat: (payload: Record<string, unknown>) => {
      state.aiCalls.push(payload);
      if (state.failAi) return Promise.reject(new AppError("DS_SERVICE_UNAVAILABLE", "AI service is unavailable"));
      return Promise.resolve({
        session_id: payload.session_id,
        intent: "tanya_info_kamar",
        reply: "Deluxe masih tersedia.",
        llm_provider: "agnes_ai_api",
        escalate_to_admin: state.escalate,
        ticket_payload: state.escalate
          ? { priority: "HIGH", category: "keluhan_fasilitas", room_number: null, summary: String(payload.message) }
          : undefined
      });
    }
  })
}));

void mock.module("@/repositories/bookings", () => ({
  findBookingByCodeWithRoomName: () => Promise.resolve(state.bookingFound)
}));

void mock.module("@/repositories/rooms", () => ({
  findRoomsWithStockCounts: () =>
    Promise.resolve([
      { room: { name: "Deluxe" }, activeUnits: 10, occupiedUnitCount: 3 },
      { room: { name: "Ekonomi" }, activeUnits: 5, occupiedUnitCount: 5 }
    ])
}));

void mock.module("@/repositories/chat", () => ({
  findSessionById: (_tx: unknown, id: string) => Promise.resolve(state.sessions.get(id)),
  insertSession: (_tx: unknown, values: { id: string; userRoomNumber: string | null }) => {
    state.sessions.set(values.id, { id: values.id, userRoomNumber: values.userRoomNumber });
    return Promise.resolve();
  },
  updateSessionContext: (_tx: unknown, id: string, values: { userRoomNumber: string }) => {
    const existing = state.sessions.get(id);
    if (existing) existing.userRoomNumber = values.userRoomNumber;
    return Promise.resolve();
  },
  insertMessage: (_tx: unknown, values: CapturedMessage) => {
    state.insertedMessages.push(values);
    return Promise.resolve(values);
  }
}));

void mock.module("@/repositories/tickets", () => ({
  insertTicket: (_tx: unknown, values: Record<string, unknown>) => {
    state.insertedTickets.push(values);
    return Promise.resolve(values);
  }
}));

const { sendChatMessage } = await import("@/services/chat");

beforeEach(resetState);

describe("sendChatMessage", () => {
  test("generates a session and sends snapshot + channel to the AI", async () => {
    const result = await sendChatMessage({ message: "kamar deluxe kosong?" });

    expect(result.session_id).toBeTruthy();
    expect(result.ticket_created).toBe(false);
    expect(state.aiCalls[0]).toMatchObject({
      channel: "web",
      room_stock_snapshot: { Deluxe: 7, Ekonomi: 0 }
    });
    expect(state.insertedMessages.map((m) => m.role)).toEqual(["USER", "ASSISTANT"]);
  });

  test("resolves user_room_number from booking_code and reuses the stored session value", async () => {
    state.bookingFound = { booking: { status: "APPROVED" }, unitCode: "D02" };

    await sendChatMessage({ session_id: "sess-9", booking_code: "KRT-X", message: "halo" });
    expect(state.aiCalls[0]).toMatchObject({ user_room_number: "D02" });

    await sendChatMessage({ session_id: "sess-9", message: "lanjut" });
    expect(state.aiCalls[1]).toMatchObject({ user_room_number: "D02" });
  });

  test("creates a structured ticket on escalation", async () => {
    state.escalate = true;

    const result = await sendChatMessage({ session_id: "sess-esc", message: "air mati" });

    expect(result.ticket_created).toBe(true);
    expect(state.insertedTickets[0]).toMatchObject({
      senderContact: "sess-esc",
      message: "air mati",
      priority: "HIGH",
      category: "keluhan_fasilitas",
      summary: "air mati"
    });
  });

  test("AI failure propagates as 502 after the USER message was persisted", async () => {
    state.failAi = true;

    expect(sendChatMessage({ session_id: "sess-fail", message: "halo" })).rejects.toThrow("AI service is unavailable");
    expect(state.insertedMessages.map((m) => m.role)).toEqual(["USER"]);
  });
});
