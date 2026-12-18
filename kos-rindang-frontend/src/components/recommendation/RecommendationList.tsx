import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  Check,
  Eye,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import type { RecommendationResult } from '../../types/recommendation.ts'
import {
  formatAddonPriceSuffix,
  formatRupiah,
} from '../../utils/formatters.ts'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface RecommendationListProps {
  recommendation: RecommendationResult | null
  errorMessage?: string | null
  isLoading: boolean
  onSelectRoom: (roomId: string) => void
  onViewDetail?: (roomId: string) => void
  onBookRoom?: (roomId: string) => void
  onRetry?: () => void
}

export function RecommendationList({
  recommendation,
  errorMessage,
  isLoading,
  onSelectRoom,
  onViewDetail,
  onBookRoom,
  onRetry,
}: RecommendationListProps) {
  const items = recommendation?.recommendations ?? []
  const topScore =
    items.length > 0 ? Math.max(...items.map((item) => item.match_score)) : 0
  const warnings = recommendation?.warnings ?? []

  return (
    <div className="bg-white border border-rindang-900/10 rounded-3xl p-6 sm:p-7 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-gray-100">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-coklat-tua">
            HASIL ANALISIS AI
          </p>
          <h2 className="font-display text-lg font-extrabold text-rindang-900 mt-0.5">
            Peringkat Rekomendasi Kamar
          </h2>
        </div>
        <span className="text-xs text-ink-muted">
          Berdasarkan profil calon penghuni
        </span>
      </div>

      {errorMessage ? (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3 text-xs text-rose-700">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span>{isLoading ? 'Memuat...' : 'Coba Lagi'}</span>
            </button>
          )}
        </div>
      ) : isLoading && !recommendation ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-ink-muted">
          <Loader2 className="w-4 h-4 animate-spin text-coklat-tua" />
          <span>Menghitung peringkat kecocokan...</span>
        </div>
      ) : (
        <div className="space-y-4">
          {warnings.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <ul className="space-y-1 leading-relaxed list-disc pl-4">
                {warnings.map((warning, index) => (
                  <li key={`${index}-${warning}`}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          {recommendation && items.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-muted">
              Belum ada rekomendasi kamar yang sesuai saat ini.
            </p>
          ) : (
            <div className="space-y-3.5">
              {items.map((item) => {
                const scorePercent = Math.round(
                  Math.max(0, Math.min(1, item.match_score)) * 100,
                )
                const isTopMatch = item.match_score === topScore
                const isAvailable = item.available_stock > 0

                return (
                  <div
                    key={item.room_id}
                    className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
                      isTopMatch
                        ? 'border-coklat-muda bg-coklat-soft'
                        : 'border-gray-100 bg-rindang-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-base font-extrabold text-rindang-900">
                            {item.rank}. {item.room_name}
                          </span>
                          {isTopMatch && (
                            <span className="px-2.5 py-0.5 rounded-full bg-rindang-900 text-coklat-emas text-[10px] font-bold">
                              {items.length > 1
                                ? 'Sesuai Profil'
                                : 'Rekomendasi Utama'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-muted mt-1">
                          <strong className="text-rindang-900">
                            {formatRupiah(item.monthly_price)}
                          </strong>
                          /bln ·{' '}
                          <span
                            className={
                              isAvailable
                                ? 'font-semibold text-emerald-700'
                                : 'font-semibold text-rose-600'
                            }
                          >
                            {isAvailable
                              ? `${item.available_stock} unit tersedia`
                              : 'Sedang penuh'}
                          </span>
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="block font-display text-lg font-extrabold text-coklat-tua leading-none tabular-nums">
                          {scorePercent}%
                        </span>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mt-0.5">
                          Match
                        </span>
                      </div>
                    </div>

                    <div className="h-2 w-full rounded-full bg-white overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-500 ${
                          isTopMatch ? 'bg-rindang-900' : 'bg-rindang-700'
                        }`}
                        style={{ width: `${scorePercent}%` }}
                      />
                    </div>

                    {item.matched_facilities.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {item.matched_facilities.map((facility) => (
                          <span
                            key={facility}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white text-[11px] font-semibold text-rindang-900 border border-rindang-900/10"
                          >
                            <Check className="w-3 h-3 text-rindang-700" />
                            <span>{facility}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {item.suggested_addons.length > 0 && (
                      <p className="text-xs text-ink-muted">
                        Saran add-on:{' '}
                        <strong className="text-rindang-900">
                          {item.suggested_addons
                            .map(
                              (addon) =>
                                `${addon.name} (${formatRupiah(addon.price)}${formatAddonPriceSuffix(addon.pricing_unit)})`,
                            )
                            .join(', ')}
                        </strong>
                      </p>
                    )}

                    <div className="pt-3 border-t border-rindang-900/10 flex flex-wrap items-center justify-end gap-2">
                      {onViewDetail && (
                        <button
                          type="button"
                          onClick={() => onViewDetail(item.room_id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-100 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detail Kamar</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onSelectRoom(item.room_id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-900 hover:text-white transition-colors cursor-pointer"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Hitung di Kalkulator</span>
                      </button>

                      {onBookRoom && (
                        <ShinyButton
                          size="sm"
                          disabled={!isAvailable}
                          onClick={() => onBookRoom(item.room_id)}
                        >
                          Booking Mandiri
                        </ShinyButton>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
