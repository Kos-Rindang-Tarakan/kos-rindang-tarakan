import type { AdminReviewSummary } from '../../types/admin.ts'

interface SentimentSummaryCardProps {
  summary: AdminReviewSummary | null
}

export function SentimentSummaryCard({ summary }: SentimentSummaryCardProps) {
  const total = summary?.total_reviews ?? 0
  const positive = summary?.positive_count ?? 0
  const negative = summary?.negative_count ?? 0
  const positivePct =
    total > 0
      ? (summary?.positive_percentage ??
        Number(((positive / total) * 100).toFixed(1)))
      : 0
  const negativePct =
    total > 0 ? Number(((negative / total) * 100).toFixed(1)) : 0
  const pendingOrNeutralCount = Math.max(0, total - positive - negative)
  const pendingOrNeutralPct =
    total > 0
      ? Number(Math.max(0, 100 - positivePct - negativePct).toFixed(1))
      : 0

  return (
    <div className="bg-rindang-900 text-white rounded-3xl p-6 sm:p-7 shadow-lg space-y-5">
      <div className="pb-4 border-b border-white/10">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-emas">
          ANALISIS SENTIMEN ULASAN · KHUSUS INTERNAL
        </p>
        <h2 className="font-display text-2xl font-extrabold mt-1">
          Ringkasan Sentimen Penghuni Pasca-Sewa
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-4">
          <p className="text-[11px] text-gray-300 font-semibold uppercase tracking-wider">
            Total Ulasan Masuk
          </p>
          <p className="font-display text-3xl font-extrabold text-white mt-1 tabular-nums">
            {total}
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/25 p-4">
          <p className="text-[11px] text-emerald-200 font-semibold uppercase tracking-wider">
            Sentimen Positif
          </p>
          <p className="font-display text-3xl font-extrabold text-emerald-200 mt-1 tabular-nums">
            {positive}{' '}
            <span className="text-base font-bold">({positivePct}%)</span>
          </p>
        </div>

        <div className="rounded-2xl bg-rose-500/15 border border-rose-400/25 p-4">
          <p className="text-[11px] text-rose-200 font-semibold uppercase tracking-wider">
            Sentimen Negatif
          </p>
          <p className="font-display text-3xl font-extrabold text-rose-200 mt-1 tabular-nums">
            {negative}{' '}
            <span className="text-base font-bold">({negativePct}%)</span>
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap justify-between gap-2 text-xs font-semibold">
          <span className="text-emerald-200">Positif {positivePct}%</span>
          {pendingOrNeutralCount > 0 && (
            <span className="text-gray-300">
              Menunggu Analisis / Netral {pendingOrNeutralPct}% (
              {pendingOrNeutralCount})
            </span>
          )}
          <span className="text-rose-200">Negatif {negativePct}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden flex">
          <div
            className="h-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${positivePct}%` }}
          />
          {pendingOrNeutralPct > 0 && (
            <div
              className="h-full bg-amber-300/70 transition-all duration-300"
              style={{ width: `${pendingOrNeutralPct}%` }}
            />
          )}
          <div
            className="h-full bg-rose-400 transition-all duration-300"
            style={{ width: `${negativePct}%` }}
          />
        </div>
      </div>
    </div>
  )
}
