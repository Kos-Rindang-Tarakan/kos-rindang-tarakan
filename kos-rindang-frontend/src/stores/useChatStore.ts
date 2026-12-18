import { create } from 'zustand'
import { sendChatMessage } from '../services/chatService.ts'
import { ApiRequestError } from '../types/api.ts'
import type { ChatUiMessage } from '../types/chat.ts'

interface ChatState {
  isOpen: boolean
  sessionId: string
  messages: ChatUiMessage[]
  isSending: boolean
  toggleOpen: () => void
  openChat: () => void
  closeChat: () => void
  sendMessage: (content: string) => Promise<void>
}

const INITIAL_MESSAGE: ChatUiMessage = {
  id: 'welcome',
  sender: 'bot',
  text: 'Halo! Selamat datang di Kos Rindang Tarakan. Tanyakan stok kamar kosong, perbandingan fasilitas, simulasi biaya, atau cara booking mandiri ya.',
}

let messageSequence = 0

function nextMessageId(prefix: string): string {
  messageSequence += 1
  return `${prefix}_${Date.now()}_${messageSequence}`
}

function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(16)
    crypto.getRandomValues(bytes)
    bytes[6] = (bytes[6] & 0x0f) | 0x40
    bytes[8] = (bytes[8] & 0x3f) | 0x80
    const hex = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16)
    const val = ch === 'x' ? rand : (rand & 0x3) | 0x8
    return val.toString(16)
  })
}

export function createSessionId(): string {
  return `sess_web_${generateUuidV4()}`
}

export function formatChatErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.code === 'RESOURCE_NOT_FOUND' || error.status === 404) {
      return 'Layanan asisten chatbot AI belum aktif di server saat ini. Untuk bantuan cepat, Anda dapat langsung menghubungi Admin via WhatsApp.'
    }
    if (error.code === 'DS_SERVICE_UNAVAILABLE' || error.status === 502) {
      return 'Layanan asisten AI sedang tidak dapat dihubungi sementara. Silakan coba lagi beberapa saat atau hubungi Admin via WhatsApp.'
    }
    if (error.code === 'RATE_LIMIT_EXCEEDED' || error.status === 429) {
      return 'Asisten sedang menerima terlalu banyak pesan. Mohon tunggu beberapa saat sebelum mengirim pertanyaan lagi.'
    }
    if (error.code === 'VALIDATION_ERROR' || error.status === 400) {
      return (
        error.details[0]?.issue ||
        'Mohon tuliskan pertanyaan yang jelas sebelum mengirim.'
      )
    }
    if (error.status >= 500) {
      return 'Maaf, asisten sedang sibuk atau mengalami gangguan sementara. Silakan coba lagi atau hubungi Admin via WhatsApp.'
    }
    return error.details[0]?.issue || error.message
  }
  return 'Maaf, asisten sedang sibuk. Anda juga dapat langsung menghubungi Admin via WhatsApp.'
}

export const useChatStore = create<ChatState>((set, get) => ({
  isOpen: false,
  sessionId: createSessionId(),
  messages: [INITIAL_MESSAGE],
  isSending: false,

  toggleOpen: () => set((state) => ({ isOpen: !state.isOpen })),
  openChat: () => set({ isOpen: true }),
  closeChat: () => set({ isOpen: false }),

  sendMessage: async (content) => {
    const clean = content.trim()
    if (!clean || get().isSending) return

    const userMsg: ChatUiMessage = {
      id: nextMessageId('user'),
      sender: 'user',
      text: clean,
    }

    set((state) => ({
      messages: [...state.messages, userMsg],
      isSending: true,
    }))

    try {
      const replyData = await sendChatMessage({
        session_id: get().sessionId,
        message: clean,
      })

      const botMsg: ChatUiMessage = {
        id: nextMessageId('bot'),
        sender: 'bot',
        text: replyData.reply,
        intent: replyData.detected_intent,
        llmProvider: replyData.llm_provider,
        ticketCreated: replyData.ticket_created,
      }

      set((state) => ({
        sessionId: replyData.session_id || state.sessionId,
        messages: [...state.messages, botMsg],
        isSending: false,
      }))
    } catch (error) {
      const errorMsg: ChatUiMessage = {
        id: nextMessageId('err'),
        sender: 'bot',
        text: formatChatErrorMessage(error),
        isError: true,
      }
      set((state) => ({
        messages: [...state.messages, errorMsg],
        isSending: false,
      }))
    }
  },
}))
