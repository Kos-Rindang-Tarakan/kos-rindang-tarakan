import { AlertCircle, Loader2 } from 'lucide-react'
import type { CalculateCostResult, Room } from '../../types/room.ts'
import { formatRupiah } from '../../utils/formatters.ts'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface EstimateSummaryCardProps {
  selectedRoom: Room | undefined
  result: CalculateCostResult | null
  errorMessage?: string | null
  isCalculating: boolean
  isDurationValid: boolean
  onBookNow: () => void
}

export function EstimateSummaryCard({
  selectedRoom,
  result,
  errorMessage,
  isCalculating,
  isDurationValid,
  onBookNow,
}: EstimateSummaryCardProps) {
  const availCount = selectedRoom?.available_stock ?? 0

  return (
    <div className="bg-rindang-900 text-white rounded-3xl p-6 sm:p-7 shadow-lg">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-emas">
            RINGKASAN ESTIMASI BIAYA
          </p>
          <h2 className="font-display text-2xl font-extrabold mt-1">
            {result?.room.name || selectedRoom?.name || 'Pilih Kamar'}
          </h2>
        </div>

        <span
          className={`text-xs font-bold shrink-0 ${
            availCount > 0 ? 'text-emerald-300' : 'text-coklat-emas'
          }`}
        >
          {availCount > 0 ? `${availCount} Unit Tersedia` : 'Sedang Penuh'}
        </span>
      </div>

      <div className="py-5 space-y-3 text-sm">
        {errorMessage ? (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-start gap-2 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        ) : isCalculating && !result ? (
          <div className="py-4 flex items-center gap-2 text-xs text-gray-300">
            <Loader2 className="w-4 h-4 animate-spin text-coklat-emas" />
            <span>Menghitung rincian biaya...</span>
          </div>
        ) : result && isDurationValid ? (
          <>
            <div className="flex justify-between gap-4 text-gray-300">
              <span>
                Subtotal Bulanan ({result.duration_months} bln)
              </span>
              <span className="font-semibold text-white shrink-0">
                {formatRupiah(result.monthly_subtotal)}
              </span>
            </div>

            {result.daily_addons_subtotal > 0 && (
              <div className="flex justify-between gap-4 text-gray-300">
                <span>Subtotal Add-ons Harian</span>
                <span className="font-semibold text-white shrink-0">
                  {formatRupiah(result.daily_addons_subtotal)}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-white/10 space-y-2">
              {result.breakdown.map((item, index) => (
                <div
                  key={`${item.label}-${index}`}
                  className="flex justify-between gap-4 text-xs text-gray-300"
                >
                  <span>{item.label}</span>
                  <span className="font-semibold text-white shrink-0">
                    {formatRupiah(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-rose-300">
            Masukkan durasi sewa bilangan bulat antara 1 hingga 24 bulan untuk
            melihat rincian biaya.
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-gray-400">Total Estimasi Biaya</p>
          <p className="font-display text-3xl font-extrabold text-coklat-emas mt-0.5">
            {isDurationValid && result
              ? formatRupiah(result.grand_total)
              : 'Durasi tidak valid'}
          </p>
        </div>

        <ShinyButton
          disabled={!isDurationValid || availCount <= 0}
          onClick={onBookNow}
        >
          Booking Mandiri
        </ShinyButton>
      </div>
    </div>
  )
}
