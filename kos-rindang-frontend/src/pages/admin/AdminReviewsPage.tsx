import { AlertCircle, Loader2, Play, RefreshCw, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx'
import { SentimentSummaryCard } from '../../components/admin/SentimentSummaryCard.tsx'
import {
  formatOperationsErrorMessage,
  useAdminOperationsStore,
} from '../../stores/admin/useAdminOperationsStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'
import type { ReviewSentiment } from '../../types/admin.ts'
import { formatDateTimeId } from '../../utils/formatters.ts'

type ReviewCategoryKey = ReviewSentiment | 'PENDING'
type SentimentFilter = ReviewCategoryKey | 'ALL'

interface SentimentMeta {
  label: string
  textClass: string
}

const SENTIMENT_META: Record<ReviewCategoryKey, SentimentMeta> = {
  POSITIF: {
    label: 'Positif',
    textClass: 'text-emerald-700',
  },
  NEGATIF: {
    label: 'Negatif',
    textClass: 'text-rose-600',
  },
  NETRAL: {
    label: 'Netral',
    textClass: 'text-slate-600',
  },
  PENDING: {
    label: 'Menunggu Analisis',
    textClass: 'text-amber-700',
  },
}

function getReviewCategory(sentiment: ReviewSentiment | null): ReviewCategoryKey {
  return sentiment ?? 'PENDING'
}

export function AdminReviewsPage() {
  const {
    reviewsData,
    isLoadingReviews,
    isBackfillingReviews,
    reviewsError,
    fetchReviews,
    backfillReviewsSentiment,
  } = useAdminOperationsStore()
  const showToast = useToastStore((state) => state.showToast)
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilter>('ALL')

  useEffect(() => {
    void fetchReviews()
  }, [fetchReviews])

  const handleBackfillSentiment = async () => {
    try {
      const result = await backfillReviewsSentiment()
      if (result.processed === 0) {
        showToast(
          'Seluruh ulasan sudah memiliki hasil analisis sentimen.',
          'info',
        )
        return
      }
      if (result.failed === 0) {
        showToast(
          `Analisis sentimen selesai untuk ${result.updated} ulasan.`,
          'success',
        )
        return
      }
      if (result.updated > 0) {
        showToast(
          `${result.updated} dari ${result.processed} ulasan berhasil dianalisis (${result.failed} gagal).`,
          'info',
        )
        return
      }
      showToast(
        `${result.failed} ulasan gagal dianalisis. Coba ulangi beberapa saat lagi atau periksa isi komentar ulasan.`,
        'error',
      )
    } catch (error) {
      showToast(
        formatOperationsErrorMessage(
          error,
          'Fitur analisis ulang ulasan belum tersedia saat ini.',
          'Gagal memproses analisis sentimen ulasan.',
        ),
        'error',
      )
    }
  }

  const allItems = reviewsData?.items ?? []
  const netralCount = allItems.filter((item) => item.sentiment === 'NETRAL').length
  const pendingCount = allItems.filter((item) => item.sentiment === null).length

  const filterTabs: Array<{ value: SentimentFilter; label: string }> = [
    { value: 'ALL', label: `Semua (${allItems.length})` },
    { value: 'POSITIF', label: 'Positif' },
    { value: 'NEGATIF', label: 'Negatif' },
    ...(netralCount > 0 ? [{ value: 'NETRAL' as const, label: `Netral (${netralCount})` }] : []),
    ...(pendingCount > 0
      ? [{ value: 'PENDING' as const, label: `Menunggu Analisis (${pendingCount})` }]
      : []),
  ]

  const activeFilter: SentimentFilter = filterTabs.some(
    (tab) => tab.value === sentimentFilter,
  )
    ? sentimentFilter
    : 'ALL'

  const filteredItems =
    activeFilter === 'ALL'
      ? allItems
      : allItems.filter(
          (item) => getReviewCategory(item.sentiment) === activeFilter,
        )

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="EVALUASI INTERNAL · SENTIMEN ULASAN"
        title="Ulasan Pasca-Sewa & Analisis Sentimen"
        description="Hasil analisis sentimen otomatis (Positif / Negatif) dari penghuni yang telah menyelesaikan masa sewa. Data ini bersifat internal dan tidak ditampilkan pada halaman publik."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isBackfillingReviews || isLoadingReviews}
              onClick={() => void handleBackfillSentiment()}
              className="btn-shiny-brown inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow cursor-pointer disabled:opacity-50"
            >
              {isBackfillingReviews ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>
                {isBackfillingReviews
                  ? 'Memproses Sentimen...'
                  : pendingCount > 0
                    ? `Analisis Sentimen (${pendingCount})`
                    : 'Analisis Ulang Sentimen'}
              </span>
            </button>
            <button
              type="button"
              disabled={isLoadingReviews || isBackfillingReviews}
              onClick={() => void fetchReviews({ force: true })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rindang-900/15 bg-white text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingReviews ? 'animate-spin' : ''}`}
              />
              <span>Muat Ulang</span>
            </button>
          </div>
        }
      />

      <SentimentSummaryCard summary={reviewsData?.summary ?? null} />

      {pendingCount > 0 && !isLoadingReviews && (
        <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>
              Ada <strong>{pendingCount}</strong> ulasan baru yang belum
              memiliki hasil analisis sentimen.
            </span>
          </div>
          <button
            type="button"
            disabled={isBackfillingReviews}
            onClick={() => void handleBackfillSentiment()}
            className="px-3.5 py-1.5 rounded-lg bg-white border border-amber-200 font-bold text-amber-900 hover:bg-amber-100/60 transition-colors cursor-pointer disabled:opacity-50 w-fit shrink-0"
          >
            {isBackfillingReviews ? 'Memproses...' : 'Proses Sekarang'}
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {filterTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSentimentFilter(tab.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  activeFilter === tab.value
                    ? 'bg-rindang-900 text-coklat-emas'
                    : 'bg-rindang-50 text-rindang-900 hover:bg-rindang-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-ink-muted">
            Menampilkan <strong className="text-rindang-900">{filteredItems.length}</strong>{' '}
            ulasan
          </span>
        </div>

        {isLoadingReviews && allItems.length === 0 ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
            <Loader2 className="w-5 h-5 animate-spin text-coklat-tua" />
            <span>Memuat analisis sentimen ulasan...</span>
          </div>
        ) : reviewsError && !isLoadingReviews ? (
          <div className="p-6">
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 font-medium">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>{reviewsError}</p>
              </div>
              <button
                type="button"
                onClick={() => void fetchReviews({ force: true })}
                className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100/70 transition-colors cursor-pointer shrink-0 w-fit"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-14 px-6 text-center text-xs text-ink-muted">
            Belum ada ulasan untuk kategori sentimen ini.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredItems.map((review) => {
              const category = getReviewCategory(review.sentiment)
              const meta = SENTIMENT_META[category]
              const confidencePct =
                typeof review.confidence_score === 'number'
                  ? Math.round(review.confidence_score * 100)
                  : null

              return (
                <div
                  key={review.id}
                  className="p-5 hover:bg-rindang-50/50 transition-colors space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-sm font-extrabold text-rindang-900">
                        {review.room_name}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-rindang-50 border border-rindang-900/10 text-ink-muted">
                        {review.booking_code}
                      </span>
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`${review.rating} dari 5 bintang`}
                      >
                        {Array.from({ length: 5 }, (_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${
                              idx < review.rating
                                ? 'text-coklat-emas fill-coklat-emas'
                                : 'text-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-xs font-bold ${meta.textClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-[11px] font-semibold text-ink-muted">
                        {confidencePct !== null
                          ? `· Tingkat Keyakinan ${confidencePct}%`
                          : '· Analisis sentimen belum diproses'}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-ink leading-relaxed">
                    "{review.comment}"
                  </p>

                  {review.created_at && (
                    <p className="text-[11px] text-ink-muted">
                      Dikirim {formatDateTimeId(review.created_at)}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
