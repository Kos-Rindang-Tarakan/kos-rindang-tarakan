import { AI_CHAT_TIMEOUT_MS, axiosClient } from '../api/axiosClient.ts'
import chatRules from '../mocks/chatRules.json'
import { ApiRequestError, type ApiResponse } from '../types/api.ts'
import type { ChatMessagePayload, ChatReplyData } from '../types/chat.ts'
import { formatRupiah } from '../utils/formatters.ts'
import {
  USE_MOCK,
  readMockAdminTickets,
  readMockRooms,
  simulateLatency,
  writeMockAdminTickets,
} from './mockHelper.ts'

export async function sendChatMessage(
  payload: ChatMessagePayload,
): Promise<ChatReplyData> {
  const cleanMessage = payload.message.trim()

  if (USE_MOCK) {
    await simulateLatency(260)

    if (!cleanMessage) {
      throw new ApiRequestError('Pesan tidak boleh kosong', 400, 'VALIDATION_ERROR')
    }

    const lowered = cleanMessage.toLowerCase()

    if (chatRules.outOfContextKeywords.some((kw) => lowered.includes(kw))) {
      return {
        session_id: payload.session_id,
        reply: chatRules.replies.outOfContext,
        detected_intent: 'lainnya_out_of_context',
        llm_provider: 'rule_guardrail',
        ticket_created: false,
      }
    }

    if (chatRules.complaintKeywords.some((kw) => lowered.includes(kw))) {
      const tickets = readMockAdminTickets()
      tickets.unshift({
        id: `tkt_${Date.now().toString().slice(-4)}`,
        sender_contact: payload.session_id,
        message: cleanMessage,
        priority: 'HIGH',
        category: 'keluhan_fasilitas',
        room_number: null,
        summary: cleanMessage,
        status: 'OPEN',
        resolved_at: null,
        created_at: new Date().toISOString(),
      })
      writeMockAdminTickets(tickets)

      return {
        session_id: payload.session_id,
        reply: chatRules.replies.complaint,
        detected_intent: 'keluhan_fasilitas',
        llm_provider: 'rule_guardrail',
        ticket_created: true,
      }
    }

    if (chatRules.bookingKeywords.some((kw) => lowered.includes(kw))) {
      return {
        session_id: payload.session_id,
        reply: chatRules.replies.booking,
        detected_intent: 'simulasi_dan_pemesanan',
        llm_provider: 'agnes_ai_api',
        ticket_created: false,
      }
    }

    const rooms = readMockRooms()
    const totalAvailable = rooms.reduce((sum, item) => sum + item.available_stock, 0)
    const roomSummary = rooms
      .map(
        (room) =>
          `${room.name} ${formatRupiah(room.monthly_price)}/bln (${room.available_stock} tersedia)`,
      )
      .join('; ')

    return {
      session_id: payload.session_id,
      reply: `Saat ini tersedia ${totalAvailable} kamar kosong: ${roomSummary}. Semua kamar dilengkapi CCTV 24 jam, parkiran, dan lingkungan asri.`,
      detected_intent: 'tanya_info_kamar',
      llm_provider: 'agnes_ai_api',
      ticket_created: false,
    }
  }

  // TODO(api-spec): Endpoint GET riwayat percakapan chatbot per session_id belum tersedia
  // di kos-rindang-api-spec, sehingga state riwayat chat sementara disimpan in-memory di client.
  const response = await axiosClient.post<ApiResponse<ChatReplyData>>(
    '/chat',
    {
      session_id: payload.session_id,
      message: cleanMessage,
    },
    {
      timeout: AI_CHAT_TIMEOUT_MS,
    },
  )
  return response.data.data
}
