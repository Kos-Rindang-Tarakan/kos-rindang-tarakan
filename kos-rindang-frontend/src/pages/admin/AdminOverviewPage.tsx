import {
  AlertCircle,
  ArrowRight,
  BedDouble,
  CalendarCheck2,
  QrCode,
  Star,
  TrendingUp,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx'
import { KpiCardGrid } from '../../components/admin/KpiCardGrid.tsx'
import { useAdminBookingStore } from '../../stores/admin/useAdminBookingStore.ts'
import { useAdminOperationsStore } from '../../stores/admin/useAdminOperationsStore.ts'
import { useAuthStore } from '../../stores/useAuthStore.ts'
import { BOOKING_STATUS_META } from '../../utils/bookingStatus.ts'
import { formatDateId, formatRupiah } from '../../utils/formatters.ts'
import {
  formatTicketCategoryLabel,
  getTicketPriorityMeta,
} from '../../utils/ticketStatus.ts'

export function AdminOverviewPage() {
  const user = useAuthStore((state) => state.user)
  const {
    kpi,
    tickets,
    isLoadingKpi,
    isLoadingTickets,
    kpiError,
    ticketsError,
    fetchKpi,
    fetchTickets,
  } = useAdminOperationsStore()
  const { items: bookings, fetchBookings } = useAdminBookingStore()

  useEffect(() => {
    void fetchKpi()
    void fetchTickets()
    void fetchBookings({ status: '', page: 1, limit: 5 })
  }, [fetchKpi, fetchTickets, fetchBookings])

  const openTickets = tickets.filter((ticket) => ticket.status === 'OPEN').slice(0, 4)
  const recentBookings = bookings.slice(0, 5)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="BERANDA ADMIN"
        title={`Selamat datang, ${user?.name || 'Admin'}`}
        description="Pantau keterisian kamar, konfirmasi pengajuan pemesanan, tindak lanjuti keluhan penghuni, dan tinjau ringkasan usaha Kos Rindang Tarakan."
        actions={
          <Link
            to="/admin/bookings"
            className="btn-shiny-brown inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold shadow"
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>Kelola Booking</span>
          </Link>
        }
      />

      <KpiCardGrid
        kpi={kpi}
        isLoading={isLoadingKpi}
        errorMessage={kpiError}
        onRetry={() => void fetchKpi({ force: true })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
            <div>
              <h2 className="font-display text-lg font-extrabold text-rindang-900">
                Pengajuan Booking Terbaru
              </h2>
              <p className="text-xs text-ink-muted">
                Ringkasan 5 transaksi pemesanan terkini
              </p>
            </div>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-bold text-coklat-tua hover:text-rindang-900"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentBookings.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">
              Belum ada data pengajuan booking.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentBookings.map((item) => {
                const statusMeta = BOOKING_STATUS_META[item.status]
                return (
                  <div
                    key={item.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-rindang-900">
                          {item.customer_name}
                        </span>
                        <span className="text-[11px] font-mono text-ink-muted">
                          {item.booking_code}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {item.room_name} · Check-in {formatDateId(item.check_in_date)} ·{' '}
                        {item.duration_months} bln (
                        <strong className="text-rindang-900">
                          {formatRupiah(item.total_estimated_cost)}
                        </strong>
                        )
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-bold shrink-0 w-fit ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <h2 className="font-display text-lg font-extrabold text-rindang-900">
                Tiket Keluhan Terbuka
              </h2>
              <Link
                to="/admin/tickets"
                className="inline-flex items-center gap-1 text-xs font-bold text-coklat-tua hover:text-rindang-900"
              >
                <span>Semua Tiket</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoadingTickets && tickets.length === 0 ? (
              <p className="text-xs text-ink-muted py-4 text-center">
                Memuat daftar tiket keluhan...
              </p>
            ) : ticketsError && tickets.length === 0 ? (
              <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-3.5 flex items-start justify-between gap-3 text-xs text-amber-900">
                <div className="flex items-start gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <p>{ticketsError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchTickets({ force: true })}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 font-bold text-amber-900 hover:bg-amber-100/60 transition-colors cursor-pointer shrink-0"
                >
                  Coba Lagi
                </button>
              </div>
            ) : openTickets.length === 0 ? (
              <p className="text-xs text-ink-muted py-4 text-center">
                Tidak ada tiket keluhan yang terbuka saat ini.
              </p>
            ) : (
              <div className="space-y-3">
                {openTickets.map((ticket) => {
                  const priorityMeta = getTicketPriorityMeta(ticket.priority)
                  const categoryLabel =
                    formatTicketCategoryLabel(ticket.category) ?? 'Keluhan'
                  const roomNumber = ticket.room_number?.trim()
                  const displayText = ticket.summary?.trim() || ticket.message

                  return (
                    <div
                      key={ticket.id}
                      className="p-3.5 rounded-2xl bg-rindang-50 border border-rindang-900/10 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {priorityMeta ? (
                            <span className={priorityMeta.badgeClass}>
                              {priorityMeta.label}
                            </span>
                          ) : (
                            <span className="text-rindang-900">
                              {categoryLabel}
                            </span>
                          )}
                          {roomNumber && (
                            <>
                              <span className="text-gray-300">·</span>
                              <span className="text-coklat-tua">
                                Kamar {roomNumber}
                              </span>
                            </>
                          )}
                        </div>
                        <span
                          title={ticket.sender_contact}
                          className="text-ink-muted font-mono text-[10px] truncate max-w-[155px]"
                        >
                          {ticket.sender_contact}
                        </span>
                      </div>
                      <p className="text-xs text-rindang-900 leading-relaxed line-clamp-2">
                        {displayText}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="bg-rindang-900 text-white rounded-3xl p-6 shadow-lg space-y-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coklat-emas">
              AKSES CEPAT
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Link
                to="/admin/rooms"
                className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-semibold transition-colors"
              >
                <BedDouble className="w-4 h-4 text-coklat-emas shrink-0" />
                <span>Master Kamar</span>
              </Link>
              <Link
                to="/admin/analytics"
                className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-semibold transition-colors"
              >
                <TrendingUp className="w-4 h-4 text-coklat-emas shrink-0" />
                <span>Prediksi Okupansi</span>
              </Link>
              <Link
                to="/admin/whatsapp"
                className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-semibold transition-colors"
              >
                <QrCode className="w-4 h-4 text-coklat-emas shrink-0" />
                <span>Bot WhatsApp</span>
              </Link>
              <Link
                to="/admin/reviews"
                className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-semibold transition-colors"
              >
                <Star className="w-4 h-4 text-coklat-emas shrink-0" />
                <span>Ulasan &amp; Sentimen</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
