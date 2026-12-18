import { AlertCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PublicPageHeader } from '../components/layout/PublicPageHeader.tsx'
import { BookingSearchForm } from '../components/tracking/BookingSearchForm.tsx'
import { BookingStatusCard } from '../components/tracking/BookingStatusCard.tsx'
import { PostStayReviewForm } from '../components/tracking/PostStayReviewForm.tsx'
import { useTrackingStore } from '../stores/useTrackingStore.ts'

export function TrackBookingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryCode = (searchParams.get('code') || '').trim().toUpperCase()
  const {
    trackedBooking,
    isLoadingTracking,
    trackingError,
    submittedReviewMessages,
    fetchTrackedBooking,
  } = useTrackingStore()

  const [codeInputOverride, setCodeInputOverride] = useState<{
    query: string
    value: string
  } | null>(null)
  const [searchTick, setSearchTick] = useState(0)

  const codeInput =
    codeInputOverride && codeInputOverride.query === queryCode
      ? codeInputOverride.value
      : queryCode

  const handleCodeChange = (value: string) => {
    setCodeInputOverride({ query: queryCode, value })
  }

  const handleSearchSubmit = (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase()
    if (!clean) return

    if (clean === queryCode) {
      setSearchTick((prev) => prev + 1)
      return
    }

    setCodeInputOverride({ query: clean, value: clean })
    setSearchParams({ code: clean })
  }

  useEffect(() => {
    if (!queryCode) return
    void fetchTrackedBooking(queryCode)
  }, [queryCode, searchTick, fetchTrackedBooking])

  const visibleBooking = queryCode ? trackedBooking : null
  const visibleErrorMessage = queryCode ? trackingError : null
  const visibleIsLoading = queryCode ? isLoadingTracking : false

  return (
    <>
      <PublicPageHeader
        eyebrow="LACAK BOOKING & ULASAN"
        title="Pantau Status Pemesanan Anda"
        description="Masukkan kode booking untuk memantau konfirmasi Admin hingga masa sewa selesai, lalu kirimkan ulasan pasca-sewa."
        actionTo="/kamar"
        actionLabel="Lihat Katalog Kamar"
      />

      <section className="py-12 sm:py-16 bg-rindang-50 min-h-[65vh]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <BookingSearchForm
            codeInput={codeInput}
            isLoading={visibleIsLoading}
            onCodeChange={handleCodeChange}
            onSubmit={handleSearchSubmit}
          />

          {visibleErrorMessage && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-xs sm:text-sm text-rose-700 font-medium">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{visibleErrorMessage}</p>
            </div>
          )}

          {visibleBooking && <BookingStatusCard booking={visibleBooking} />}

          {visibleBooking && visibleBooking.status === 'COMPLETED' && (
            <PostStayReviewForm
              key={visibleBooking.booking_code}
              bookingCode={visibleBooking.booking_code}
              submittedMessage={
                submittedReviewMessages[visibleBooking.booking_code] ??
                (!visibleBooking.can_submit_review
                  ? 'Terima kasih! Ulasan pasca-sewa untuk kode booking ini sudah tercatat dan digunakan untuk evaluasi internal pengelola Kos Rindang.'
                  : null)
              }
            />
          )}
        </div>
      </section>
    </>
  )
}
