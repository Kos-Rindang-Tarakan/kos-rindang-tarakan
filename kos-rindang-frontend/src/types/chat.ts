export type ChatIntent =
  | 'tanya_info_kamar'
  | 'simulasi_dan_pemesanan'
  | 'keluhan_fasilitas'
  | 'lainnya_out_of_context'
  | (string & {})

export type LlmProvider =
  | 'agnes_ai_api'
  | 'instabox_local_llm'
  | 'rule_guardrail'
  | 'cache'
  | 'graceful_fallback'
  | (string & {})

export interface ChatMessagePayload {
  session_id: string
  message: string
}

export interface ChatReplyData {
  session_id: string
  reply: string
  detected_intent: ChatIntent
  llm_provider: LlmProvider
  ticket_created: boolean
}

export interface ChatUiMessage {
  id: string
  sender: 'user' | 'bot'
  text: string
  intent?: ChatIntent
  llmProvider?: LlmProvider
  ticketCreated?: boolean
  isError?: boolean
}
