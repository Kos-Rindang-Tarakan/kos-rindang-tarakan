import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Loader2,
  MessageCircle,
  Search,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import type { AdminBookingItem, PaginationMeta } from '../../types/admin.ts'
import type { BookingStatus } from '../../types/booking.ts'
import { BOOKING_STATUS_META } from '../../utils/bookingStatus.ts'
import {
  formatDateId,
  formatDateTimeId,
  formatRupiah,
  normalizePhoneNumber,
} from '../../utils/formatters.ts'

export type BookingActionType = 'approve' | 'reject' | 'complete'

interface BookingTableProps {
  items: AdminBookingItem[]
  pagination: PaginationMeta
  statusFilter: BookingStatus | ''
  isLoading: boolean
  errorMessage?: string | null
  processingId: string | null
  onStatusFilterChange: (status: BookingStatus | '') => void
  onPageChange: (page: number) => void
  onRetry?: () => void
  onSelectAction: (booking: AdminBookingItem, action: BookingActionType) => void
}

const STATUS_TABS: { value: BookingStatus | ''; label: string }[] = [
  { value: '', label: 'Semua' },
  { value: 'PENDING_SOFT_HOLD', label: 'Menunggu Konfirmasi' },
  { value: 'APPROVED', label: 'Disetujui' },
  { value: 'COMPLETED', label: 'Selesai' },
  { value: 'REJECTED', label: 'Ditolak' },
]

export function BookingTable({
  items,
  pagination,
  statusFilter,
  isLoading,
  errorMessage,
  processingId,
  onStatusFilterChange,
  onPageChange,
  onRetry,
  onSelectAction,
}: BookingTableProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const hasSearchQuery = searchQuery.trim().length > 0

  const visibleItems = items.filter((item) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      item.booking_code.toLowerCase().includes(q) ||
      item.customer_name.toLowerCase().includes(q) ||
      item.room_name.toLowerCase().includes(q) ||
      (item.unit_code?.toLowerCase().includes(q) ?? false) ||
      item.customer_phone.toLowerCase().includes(q)
    )
  })

  return (
    <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value
            return (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => onStatusFilterChange(tab.value)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-rindang-900 text-coklat-emas shadow-xs'
                    : 'bg-rindang-50 text-rindang-900 hover:bg-rindang-100'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Cari kode, nama, atau kamar..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-rindang-50 border border-rindang-900/15 text-xs font-medium text-rindang-900 focus:outline-none focus:border-coklat-muda"
          />
        </div>
      </div>

      {isLoading && items.length === 0 ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
          <Loader2 className="w-5 h-5 animate-spin text-coklat-tua" />
          <span>Memuat daftar pengajuan booking...</span>
        </div>
      ) : errorMessage && items.length === 0 ? (
        <div className="py-14 px-6 text-center space-y-3">
          <AlertCircle className="w-9 h-9 text-rose-600 mx-auto" />
          <p className="font-display text-base font-bold text-rindang-900">
            Gagal memuat daftar booking
          </p>
          <p className="text-xs text-rose-700">{errorMessage}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 rounded-lg border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer"
            >
              Coba Lagi
            </button>
          )}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="py-14 px-6 text-center space-y-2.5">
          <p className="font-display text-base font-bold text-rindang-900">
            {hasSearchQuery
              ? 'Tidak ada booking yang cocok di halaman ini'
              : 'Belum ada data pengajuan booking'}
          </p>
          <p className="text-xs text-ink-muted">
            {hasSearchQuery
              ? 'Coba kata kunci lain atau bersihkan pencarian untuk melihat semua data pada halaman ini.'
              : 'Coba ubah filter status untuk melihat kategori pemesanan lainnya.'}
          </p>
          {hasSearchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 rounded-lg border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer"
            >
              Reset Pencarian
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          {errorMessage && (
            <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 text-xs text-rose-700">
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </span>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="font-bold underline shrink-0 cursor-pointer"
                >
                  Coba Lagi
                </button>
              )}
            </div>
          )}
          <table className="w-full text-left border-collapse min-w-[880px] text-xs">
            <thead className="bg-rindang-50 border-b border-rindang-900/10 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="py-3.5 px-5">Kode Booking</th>
                <th className="py-3.5 px-4">Calon Penghuni</th>
                <th className="py-3.5 px-4">Kamar &amp; Jadwal</th>
                <th className="py-3.5 px-4">Estimasi Total</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi Validasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleItems.map((booking) => {
                const statusMeta = BOOKING_STATUS_META[booking.status]
                const isBusy = processingId === booking.id
                const waPhone = normalizePhoneNumber(booking.customer_phone)

                return (
                  <tr
                    key={booking.id}
                    className="hover:bg-rindang-50/60 transition-colors"
                  >
                    <td className="py-4 px-5 align-top">
                      <p className="font-display font-extrabold text-rindang-900 text-sm">
                        {booking.booking_code}
                      </p>
                      <p className="text-[11px] text-ink-muted mt-0.5">
                        {booking.created_at
                          ? formatDateTimeId(booking.created_at)
                          : 'Baru dibuat'}
                      </p>
                    </td>

                    <td className="py-4 px-4 align-top">
                      <p className="font-bold text-rindang-900">
                        {booking.customer_name}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {booking.occupation}
                      </p>
                      <a
                        href={`https://wa.me/${waPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rindang-700 hover:underline mt-1"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>+{waPhone || booking.customer_phone}</span>
                      </a>
                    </td>

                    <td className="py-4 px-4 align-top">
                      <p className="font-bold text-rindang-900">
                        {booking.room_name}
                        {booking.unit_code && (
                          <span className="ml-1.5 font-mono text-[11px] text-coklat-tua">
                            · {booking.unit_code}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-ink-muted mt-0.5">
                        Masuk: {formatDateId(booking.check_in_date)}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        Durasi: {booking.duration_months} Bulan
                      </p>
                    </td>

                    <td className="py-4 px-4 align-top">
                      <p className="font-display font-extrabold text-sm text-coklat-tua">
                        {formatRupiah(booking.total_estimated_cost)}
                      </p>
                    </td>

                    <td className="py-4 px-4 align-top">
                      <span className={`text-xs font-bold ${statusMeta.badgeClass}`}>
                        {statusMeta.label}
                      </span>
                    </td>

                    <td className="py-4 px-5 align-top text-right">
                      {booking.status === 'PENDING_SOFT_HOLD' ? (
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onSelectAction(booking, 'approve')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rindang-900 hover:bg-rindang-800 text-coklat-emas font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Setujui</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onSelectAction(booking, 'reject')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </button>
                        </div>
                      ) : booking.status === 'APPROVED' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onSelectAction(booking, 'complete')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-coklat-soft border border-coklat-muda/40 hover:bg-coklat-muda hover:text-white text-coklat-tua font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Flag className="w-3.5 h-3.5" />
                          )}
                          <span>Tandai Selesai</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-gray-400 font-medium">
                          Selesai diproses
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="px-5 py-3.5 bg-rindang-50/70 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-muted">
        <p>
          Menampilkan <strong className="text-rindang-900">{visibleItems.length}</strong>{' '}
          dari <strong className="text-rindang-900">{pagination.total_items}</strong>{' '}
          booking · Halaman {pagination.page} dari {pagination.total_pages}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1 || isLoading}
            onClick={() => onPageChange(pagination.page - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rindang-900/15 bg-white text-rindang-900 font-semibold hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Sebelumnya</span>
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.total_pages || isLoading}
            onClick={() => onPageChange(pagination.page + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rindang-900/15 bg-white text-rindang-900 font-semibold hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
