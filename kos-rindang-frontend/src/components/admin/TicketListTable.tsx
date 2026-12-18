import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { useState } from 'react'
import type {
  AdminTicket,
  TicketPriority,
  TicketStatus,
} from '../../types/admin.ts'
import { formatDateTimeId } from '../../utils/formatters.ts'
import {
  TICKET_STATUS_META,
  formatTicketCategoryLabel,
  getTicketPriorityMeta,
} from '../../utils/ticketStatus.ts'

interface TicketListTableProps {
  tickets: AdminTicket[]
  isLoading: boolean
  errorMessage?: string | null
  resolvingId: string | null
  onSelectResolve: (ticket: AdminTicket) => void
  onRetry?: () => void
}

export function TicketListTable({
  tickets,
  isLoading,
  errorMessage = null,
  resolvingId,
  onSelectResolve,
  onRetry,
}: TicketListTableProps) {
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'ALL'>('ALL')
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | 'ALL'>(
    'ALL',
  )

  const filtered = tickets.filter((ticket) => {
    if (statusFilter !== 'ALL' && ticket.status !== statusFilter) return false
    if (
      priorityFilter !== 'ALL' &&
      ticket.priority?.trim().toUpperCase() !== priorityFilter
    ) {
      return false
    }
    return true
  })

  return (
    <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { value: 'ALL', label: 'Semua Status' },
              { value: 'OPEN', label: 'Terbuka' },
              { value: 'RESOLVED', label: 'Selesai' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-rindang-900 text-coklat-emas'
                  : 'bg-rindang-50 text-rindang-900 hover:bg-rindang-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rindang-50 border border-rindang-900/15 text-xs">
          <span className="font-semibold text-ink-muted">Prioritas:</span>
          <select
            value={priorityFilter}
            onChange={(event) =>
              setPriorityFilter(event.target.value as TicketPriority | 'ALL')
            }
            className="bg-transparent font-bold text-rindang-900 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Semua Prioritas</option>
            <option value="HIGH">Prioritas Tinggi</option>
            <option value="MEDIUM">Prioritas Sedang</option>
          </select>
        </label>
      </div>

      {isLoading && tickets.length === 0 ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
          <Loader2 className="w-5 h-5 animate-spin text-coklat-tua" />
          <span>Memuat daftar tiket keluhan...</span>
        </div>
      ) : errorMessage && !isLoading ? (
        <div className="p-6">
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 font-medium">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{errorMessage}</p>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100/70 transition-colors cursor-pointer shrink-0 w-fit"
              >
                Coba Lagi
              </button>
            )}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-14 px-6 text-center space-y-1">
          <p className="font-display text-base font-bold text-rindang-900">
            Tidak ada tiket keluhan untuk filter ini
          </p>
          <p className="text-xs text-ink-muted">
            Semua laporan keluhan fasilitas yang diteruskan dari Asisten Chat Website akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {filtered.map((ticket) => {
            const isOpen = ticket.status === 'OPEN'
            const isBusy = resolvingId === ticket.id
            const priorityMeta = getTicketPriorityMeta(ticket.priority)
            const categoryLabel = formatTicketCategoryLabel(ticket.category)
            const roomNumber = ticket.room_number?.trim() || null
            const summaryText = ticket.summary?.trim() || ''
            const messageText = ticket.message.trim()
            const hasDistinctSummary = Boolean(
              summaryText && summaryText !== messageText,
            )
            const statusMeta = TICKET_STATUS_META[ticket.status]

            return (
              <div
                key={ticket.id}
                className="p-5 hover:bg-rindang-50/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span className="font-mono font-bold text-rindang-900">
                      #{ticket.id}
                    </span>

                    {priorityMeta && (
                      <>
                        <span className="text-gray-300">·</span>
                        <span className={`font-bold ${priorityMeta.badgeClass}`}>
                          {priorityMeta.label}
                        </span>
                      </>
                    )}

                    {categoryLabel && (
                      <>
                        <span className="text-gray-300">·</span>
                        <span className="font-semibold text-ink-muted">
                          {categoryLabel}
                        </span>
                      </>
                    )}

                    {roomNumber && (
                      <>
                        <span className="text-gray-300">·</span>
                        <span className="font-bold text-coklat-tua">
                          Kamar {roomNumber}
                        </span>
                      </>
                    )}

                    <span className="text-gray-300">·</span>
                    <span className={`font-bold ${statusMeta.badgeClass}`}>
                      {statusMeta.label}
                    </span>

                    <span className="text-gray-300">·</span>
                    <span className="text-[11px] text-ink-muted">
                      {ticket.created_at
                        ? formatDateTimeId(ticket.created_at)
                        : 'Baru masuk'}
                    </span>
                  </div>

                  {hasDistinctSummary ? (
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-rindang-900 leading-snug">
                        {summaryText}
                      </p>
                      <p className="text-xs text-ink-muted leading-relaxed">
                        {ticket.message}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-rindang-900 leading-relaxed">
                      {ticket.message}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                    <span>
                      ID Percakapan:{' '}
                      <span className="font-mono font-semibold text-rindang-900 break-all">
                        {ticket.sender_contact}
                      </span>
                    </span>
                    {ticket.status === 'RESOLVED' && ticket.resolved_at && (
                      <span>
                        · Diselesaikan {formatDateTimeId(ticket.resolved_at)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isOpen ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onSelectResolve(ticket)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rindang-900 hover:bg-rindang-800 text-coklat-emas text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>Tandai Selesai</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rindang-700 px-3 py-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Terselesaikan</span>
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
