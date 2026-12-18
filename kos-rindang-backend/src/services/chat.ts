import config from "@/config";
import { db } from "@/db";
import { createAiClient } from "@/lib/aiClient";
import * as bookingsRepository from "@/repositories/bookings";
import * as chatRepository from "@/repositories/chat";
import * as roomsRepository from "@/repositories/rooms";
import * as ticketsRepository from "@/repositories/tickets";
import type { CreateChatInput } from "@/schemas/chat";

export interface ChatReply {
  session_id: string;
  reply: string;
  detected_intent: string;
  llm_provider: string;
  ticket_created: boolean;
}

export async function sendChatMessage(input: CreateChatInput): Promise<ChatReply> {
  const sessionId = input.session_id ?? crypto.randomUUID();

  // Resolve personalization context: a booking_code only ever *adds*
  // context; unresolvable codes are silently ignored (no error oracle).
  let resolvedRoomNumber: string | undefined;
  if (input.booking_code) {
    const found = await bookingsRepository.findBookingByCodeWithRoomName(input.booking_code);
    if (found && (found.booking.status === "APPROVED" || found.booking.status === "COMPLETED") && found.unitCode) {
      resolvedRoomNumber = found.unitCode;
    }
  }

  // Tx1: session + user message are recorded even if the AI call fails.
  const userRoomNumber = await db.transaction(async (tx) => {
    const existing = await chatRepository.findSessionById(tx, sessionId);

    if (!existing) {
      await chatRepository.insertSession(tx, {
        id: sessionId,
        bookingCode: input.booking_code ?? null,
        userRoomNumber: resolvedRoomNumber ?? null
      });
    } else if (resolvedRoomNumber && resolvedRoomNumber !== existing.userRoomNumber) {
      await chatRepository.updateSessionContext(tx, sessionId, {
        bookingCode: input.booking_code as string,
        userRoomNumber: resolvedRoomNumber
      });
    }

    await chatRepository.insertMessage(tx, {
      sessionId,
      role: "USER",
      content: input.message
    });

    return resolvedRoomNumber ?? existing?.userRoomNumber ?? undefined;
  });

  const stockRows = await roomsRepository.findRoomsWithStockCounts();
  const roomStockSnapshot = Object.fromEntries(
    stockRows.map((row) => [row.room.name, Math.max(row.activeUnits - row.occupiedUnitCount, 0)])
  );

  const ai = await createAiClient(config.ai.baseUrl).chat({
    message: input.message,
    session_id: sessionId,
    channel: "web",
    room_stock_snapshot: roomStockSnapshot,
    ...(userRoomNumber ? { user_room_number: userRoomNumber } : {})
  });

  // Tx2: assistant reply (+ escalation ticket) committed atomically.
  await db.transaction(async (tx) => {
    await chatRepository.insertMessage(tx, {
      sessionId,
      role: "ASSISTANT",
      content: ai.reply,
      intent: ai.intent,
      llmProvider: ai.llm_provider,
      ticketCreated: ai.escalate_to_admin
    });

    if (ai.escalate_to_admin) {
      await ticketsRepository.insertTicket(tx, {
        senderContact: sessionId,
        message: input.message,
        priority: ai.ticket_payload?.priority ?? null,
        category: ai.ticket_payload?.category ?? null,
        roomNumber: ai.ticket_payload?.room_number ?? null,
        summary: ai.ticket_payload?.summary ?? input.message
      });
    }
  });

  return {
    session_id: ai.session_id ?? sessionId,
    reply: ai.reply,
    detected_intent: ai.intent,
    llm_provider: ai.llm_provider,
    ticket_created: ai.escalate_to_admin
  };
}
