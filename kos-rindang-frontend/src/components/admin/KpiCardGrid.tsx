import { AlertCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AdminKpiData } from '../../types/admin.ts'

interface KpiCardGridProps {
  kpi: AdminKpiData | null
  isLoading: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

export function KpiCardGrid({
  kpi,
  isLoading,
  errorMessage = null,
  onRetry,
}: KpiCardGridProps) {
  if (isLoading && !kpi) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-32 rounded-2xl bg-white border border-rindang-900/10 p-5 animate-pulse"
          />
        ))}
      </div>
    )
  }

  const unavailableSubtext = isLoading
    ? 'Memuat data ringkasan...'
    : 'Data ringkasan belum tersedia'

  const cards = [
    {
      label: 'Tingkat Okupansi',
      value: kpi ? `${kpi.occupancy_rate_percentage}%` : '—',
      subtext: kpi
        ? `${kpi.occupied_rooms} terisi · ${kpi.available_rooms} kosong dari ${kpi.total_rooms} unit`
        : unavailableSubtext,
      to: '/admin/rooms',
    },
    {
      label: 'Menunggu Konfirmasi',
      value: kpi ? String(kpi.pending_bookings_count) : '—',
      subtext: kpi ? 'Pengajuan menunggu validasi admin' : unavailableSubtext,
      to: '/admin/bookings',
    },
    {
      label: 'Tiket Keluhan Terbuka',
      value: kpi ? String(kpi.open_tickets_count) : '—',
      subtext: kpi ? 'Perlu tindak lanjut pengelola' : unavailableSubtext,
      to: '/admin/tickets',
    },
    {
      label: 'Sentimen Positif',
      value: kpi ? `${kpi.positive_sentiment_percentage}%` : '—',
      subtext: kpi
        ? 'Evaluasi ulasan penghuni (Internal)'
        : unavailableSubtext,
      to: '/admin/reviews',
    },
  ] as const

  return (
    <div className="space-y-3">
      {errorMessage && !isLoading && !kpi && (
        <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>{errorMessage}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1 rounded-lg bg-white border border-amber-200 font-bold text-amber-900 hover:bg-amber-100/60 transition-colors cursor-pointer w-fit shrink-0"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="group bg-white rounded-2xl border border-rindang-900/10 shadow-card p-5 hover:border-coklat-muda/60 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {card.label}
            </p>

            <div>
              <p className="font-display text-3xl font-extrabold text-rindang-900 tabular-nums">
                {card.value}
              </p>
              <p className="text-[11px] text-ink-muted mt-1">{card.subtext}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
