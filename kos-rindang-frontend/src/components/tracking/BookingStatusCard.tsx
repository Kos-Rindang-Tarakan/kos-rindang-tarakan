import {
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  MessageCircle,
  User,
  Wallet,
} from 'lucide-react'
import { SITE_CONFIG } from '../../config/siteConfig.ts'
import type { BookingTrackingData } from '../../types/booking.ts'
import { BOOKING_STATUS_META } from '../../utils/bookingStatus.ts'
import { formatDateId, formatRupiah } from '../../utils/formatters.ts'

const TIMELINE_STEPS = [
  { step: 1, label: 'Menunggu Konfirmasi' },
  { step: 2, label: 'Disetujui Admin' },
  { step: 3, label: 'Masa Sewa Selesai' },
] as const

interface BookingStatusCardProps {
  booking: BookingTrackingData
}

export function BookingStatusCard({ booking }: BookingStatusCardProps) {
  const meta = BOOKING_STATUS_META[booking.status]
  const waConfirmText = `Halo Admin Kos Rindang Tarakan, saya ${booking.customer_name} ingin mengonfirmasi status pemesanan dengan kode booking ${booking.booking_code} (${booking.room_name}).`

  return (
    <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6 sm:p-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-gray-100">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
            KODE BOOKING
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-rindang-900 mt-0.5">
            {booking.booking_code}
          </h3>
        </div>
        <div className="sm:text-right shrink-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-muted">
            STATUS PEMESANAN
          </p>
          <p className={`text-sm font-extrabold mt-0.5 ${meta.badgeClass}`}>
            {meta.label}
          </p>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-ink-muted leading-relaxed bg-rindang-50 border border-rindang-900/10 rounded-2xl p-4">
        {meta.description}
      </p>

      {booking.status !== 'REJECTED' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {TIMELINE_STEPS.map((item) => {
            const reached = meta.stepIndex >= item.step
            return (
              <div
                key={item.step}
                className={`rounded-2xl p-3.5 border flex items-center gap-3 ${
                  reached
                    ? 'bg-rindang-100/70 border-rindang-700/25 text-rindang-900'
                    : 'bg-gray-50 border-gray-200 text-gray-400'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    reached
                      ? 'bg-rindang-900 text-coklat-emas'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {reached ? <CheckCircle2 className="w-4 h-4" /> : item.step}
                </span>
                <span className="text-xs font-bold">{item.label}</span>
              </div>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-rindang-50">
          <User className="w-4 h-4 text-coklat-tua mt-0.5 shrink-0" />
          <div>
            <p className="text-[11px] text-ink-muted">Nama Penghuni</p>
            <p className="text-sm font-bold text-rindang-900">
              {booking.customer_name}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-rindang-50">
          <Home className="w-4 h-4 text-coklat-tua mt-0.5 shrink-0" />
          <div>
            <p className="text-[11px] text-ink-muted">Tipe Kamar</p>
            <p className="text-sm font-bold text-rindang-900">
              {booking.room_name}
              {booking.unit_code ? ` · Unit ${booking.unit_code}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-rindang-50">
          <Calendar className="w-4 h-4 text-coklat-tua mt-0.5 shrink-0" />
          <div>
            <p className="text-[11px] text-ink-muted">Tanggal Masuk &amp; Durasi</p>
            <p className="text-sm font-bold text-rindang-900">
              {formatDateId(booking.check_in_date)} · {booking.duration_months}{' '}
              Bulan
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-coklat-soft">
          <Wallet className="w-4 h-4 text-coklat-tua mt-0.5 shrink-0" />
          <div>
            <p className="text-[11px] text-ink-muted">Estimasi Total Biaya</p>
            <p className="text-sm font-extrabold text-rindang-900">
              {formatRupiah(booking.total_estimated_cost)}
            </p>
          </div>
        </div>
      </div>

      {booking.status === 'PENDING_SOFT_HOLD' && (
        <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <Clock className="w-4 h-4 text-coklat-tua shrink-0" />
            <span>Belum konfirmasi pembayaran ke pengelola?</span>
          </div>
          <a
            href={`https://wa.me/${SITE_CONFIG.adminWaNumber}?text=${encodeURIComponent(waConfirmText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-shiny-brown inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold shadow shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Konfirmasi via WhatsApp</span>
          </a>
        </div>
      )}
    </div>
  )
}
