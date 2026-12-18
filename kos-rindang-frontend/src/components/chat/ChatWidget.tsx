import { Loader2, MessageCircle, Send, Ticket, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { SITE_CONFIG } from '../../config/siteConfig.ts'
import { useChatStore } from '../../stores/useChatStore.ts'
import type { ChatIntent, ChatUiMessage, LlmProvider } from '../../types/chat.ts'
import { renderChatMarkdown } from '../../utils/chatMarkdown.tsx'
import { ShinyButton } from '../ui/ShinyButton.tsx'

const CHAT_INTENT_LABELS: Record<ChatIntent, string> = {
  tanya_info_kamar: 'Info Kamar & Harga',
  simulasi_dan_pemesanan: 'Simulasi & Booking',
  keluhan_fasilitas: 'Keluhan Fasilitas',
  lainnya_out_of_context: 'Di Luar Topik Kos',
}

const FALLBACK_PROVIDER_META: Partial<
  Record<LlmProvider, { label: string; textClass: string }>
> = {
  instabox_local_llm: {
    label: 'Asisten Cadangan',
    textClass: 'text-rindang-700',
  },
  graceful_fallback: {
    label: 'Respon Otomatis Terbatas',
    textClass: 'text-amber-700',
  },
}

const WHATSAPP_FALLBACK_URL = `https://wa.me/${SITE_CONFIG.adminWaNumber}?text=${encodeURIComponent(
  'Halo Admin Kos Rindang, saya membutuhkan informasi terkait kamar atau pemesanan.',
)}`

const QUICK_PROMPTS = [
  {
    label: 'Kamar kosong?',
    prompt: 'Kamar apa saja yang masih kosong dan berapa harganya?',
    muted: false,
  },
  {
    label: 'Deluxe vs Exclusive',
    prompt: 'Apa beda fasilitas Deluxe dan Exclusive?',
    muted: false,
  },
  {
    label: 'Cara booking',
    prompt: 'Bagaimana cara booking kamar?',
    muted: false,
  },
  {
    label: 'Lapor keluhan',
    prompt: 'AC di kamar kurang dingin, bisa dibantu dicek?',
    muted: true,
  },
] as const

interface ChatPanelProps {
  messages: ChatUiMessage[]
  isSending: boolean
  inputValue: string
  onInputChange: (value: string) => void
  onSubmit: (event: FormEvent) => void
  onSelectQuickPrompt: (prompt: string) => void
  onClose: () => void
}

function ChatMessageBubble({ msg }: { msg: ChatUiMessage }) {
  if (msg.sender === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[82%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-rindang-900 text-white whitespace-pre-line break-words">
          {msg.text}
        </div>
      </div>
    )
  }

  const intentLabel = msg.intent
    ? (CHAT_INTENT_LABELS[msg.intent] ?? 'Informasi Kos')
    : null
  const providerMeta = msg.llmProvider
    ? FALLBACK_PROVIDER_META[msg.llmProvider]
    : undefined

  return (
    <div className="flex justify-start">
      <div
        className={`max-w-[86%] min-w-0 px-3.5 py-2.5 rounded-2xl rounded-bl-sm shadow-sm space-y-2 ${
          msg.isError
            ? 'bg-amber-50/80 border border-amber-200 text-amber-950'
            : 'bg-white border border-rindang-900/15 text-gray-700'
        }`}
      >
        {(intentLabel || providerMeta) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            {intentLabel && (
              <span className="font-bold text-coklat-tua">{intentLabel}</span>
            )}
            {intentLabel && providerMeta && (
              <span className="text-gray-300">·</span>
            )}
            {providerMeta && (
              <span className={`font-semibold ${providerMeta.textClass}`}>
                {providerMeta.label}
              </span>
            )}
          </div>
        )}
        <div className="space-y-1.5 break-words min-w-0">
          {renderChatMarkdown(msg.text)}
        </div>
        {msg.ticketCreated && (
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <Ticket className="w-3 h-3 shrink-0" />
            <span>Laporan diteruskan ke Admin Kos Rindang</span>
          </p>
        )}
        {msg.isError && (
          <a
            href={WHATSAPP_FALLBACK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rindang-900 text-coklat-emas text-[11px] font-bold hover:bg-rindang-800 transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Hubungi Admin via WhatsApp</span>
          </a>
        )}
      </div>
    </div>
  )
}

export function ChatPanel({
  messages,
  isSending,
  inputValue,
  onInputChange,
  onSubmit,
  onSelectQuickPrompt,
  onClose,
}: ChatPanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const hasUserChat = messages.some((msg) => msg.sender === 'user')

  useEffect(() => {
    if (!scrollContainerRef.current) return
    scrollContainerRef.current.scrollTop =
      scrollContainerRef.current.scrollHeight
  }, [messages, isSending])

  return (
    <div className="mb-3 w-[calc(100vw-2.5rem)] max-w-[370px] bg-white rounded-3xl shadow-2xl border border-rindang-900/15 overflow-hidden flex flex-col max-h-[min(520px,calc(100dvh-10rem))]">
      <div className="bg-rindang-900 text-white px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/logo-icon-square-512.png"
            alt="Logo Kos Rindang"
            className="w-9 h-9 rounded-xl border border-coklat-emas/40 object-cover shrink-0"
          />
          <div>
            <p className="text-sm font-bold leading-none">
              Asisten Kos Rindang
            </p>
            <p className="text-[11px] text-emerald-300 mt-0.5">
              Online 24/7 · Info Kamar &amp; Booking
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-gray-300 hover:text-white transition-colors cursor-pointer"
          aria-label="Tutup Chat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div
        ref={scrollContainerRef}
        className="p-4 space-y-3 overflow-y-auto flex-1 bg-rindang-50 text-xs leading-relaxed min-h-[240px]"
      >
        {messages.map((msg) => (
          <ChatMessageBubble key={msg.id} msg={msg} />
        ))}

        {isSending && (
          <div className="flex justify-start">
            <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-white border border-rindang-900/15 text-ink-muted inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-coklat-tua" />
              <span>Mengetik jawaban...</span>
            </div>
          </div>
        )}
      </div>

      {!hasUserChat && (
        <div className="px-3 py-2.5 bg-white border-t border-gray-100 grid grid-cols-2 gap-1.5">
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={isSending}
              onClick={() => onSelectQuickPrompt(item.prompt)}
              className={`w-full px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-center truncate transition-colors cursor-pointer ${
                item.muted
                  ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  : 'bg-coklat-soft text-coklat-tua hover:bg-coklat-muda hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="p-3 bg-white border-t border-gray-100 flex gap-2"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(event) => onInputChange(event.target.value)}
          placeholder="Tanya harga, stok, fasilitas..."
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-coklat-muda"
        />
        <ShinyButton
          type="submit"
          size="sm"
          disabled={!inputValue.trim() || isSending}
          aria-label="Kirim Pesan"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Kirim</span>
        </ShinyButton>
      </form>
    </div>
  )
}

export function ChatWidget() {
  const { isOpen, messages, isSending, toggleOpen, closeChat, sendMessage } =
    useChatStore()
  const [inputValue, setInputValue] = useState('')

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!inputValue.trim() || isSending) return
    const nextMessage = inputValue
    setInputValue('')
    await sendMessage(nextMessage)
  }

  return (
    <div className="fixed bottom-15 right-5 sm:right-6 z-40">
      {isOpen && (
        <ChatPanel
          messages={messages}
          isSending={isSending}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSubmit={handleSubmit}
          onSelectQuickPrompt={(prompt) => void sendMessage(prompt)}
          onClose={closeChat}
        />
      )}

      <button
        type="button"
        onClick={toggleOpen}
        className={`ml-auto flex items-center justify-center gap-2.5 px-5.5 py-3.5 rounded-full bg-rindang-900 hover:bg-rindang-800 text-coklat-emas text-[13px] font-bold shadow-xl border border-coklat-emas/40 transition-all hover:scale-105 cursor-pointer ${
          isOpen ? '' : 'chat-trigger-bounce'
        }`}
      >
        <img
          src="/images/logo-icon-transparent-gold.png"
          alt=""
          aria-hidden="true"
          className="h-[18px] w-auto object-contain shrink-0"
        />
        <span>Tanya Kos Rindang</span>
      </button>
    </div>
  )
}
