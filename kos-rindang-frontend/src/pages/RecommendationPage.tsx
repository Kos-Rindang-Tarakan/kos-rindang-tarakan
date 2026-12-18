import { ArrowRight, BedDouble } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PublicPageHeader } from '../components/layout/PublicPageHeader.tsx'
import { RecommendationList } from '../components/recommendation/RecommendationList.tsx'
import { RecommendationProfileForm } from '../components/recommendation/RecommendationProfileForm.tsx'
import { useBookingStore } from '../stores/useBookingStore.ts'
import { useRecommendationStore } from '../stores/useRecommendationStore.ts'
import { useRoomStore } from '../stores/useRoomStore.ts'
import { useToastStore } from '../stores/useToastStore.ts'

export function RecommendationPage() {
  const navigate = useNavigate()
  const rooms = useRoomStore((state) => state.rooms)
  const { openDetail, openBooking } = useBookingStore()
  const showToast = useToastStore((state) => state.showToast)
  const {
    lastSubmittedProfile,
    recommendation,
    recError,
    isLoadingRec,
    fetchRecommendation,
  } = useRecommendationStore()

  useEffect(() => {
    if (
      rooms.length === 0 ||
      recommendation !== null ||
      recError !== null ||
      isLoadingRec
    ) {
      return
    }

    const timer = window.setTimeout(() => {
      void fetchRecommendation(lastSubmittedProfile)
    }, 80)

    return () => {
      window.clearTimeout(timer)
    }
  }, [
    rooms.length,
    recommendation,
    recError,
    isLoadingRec,
    lastSubmittedProfile,
    fetchRecommendation,
  ])

  const handleCalculateRoom = (roomId: string) => {
    showToast('Membuka kalkulator untuk tipe kamar pilihan.')
    navigate(`/kalkulator?room=${encodeURIComponent(roomId)}`)
  }

  return (
    <>
      <PublicPageHeader
        eyebrow="REKOMENDASI KAMAR AI"
        title="Temukan Tipe Kamar yang Paling Cocok"
        description="Sesuaikan profil pekerjaan, usia, jarak lokasi kerja, dan fasilitas incaran untuk melihat peringkat kecocokan tipe kamar secara instan."
        actionTo="/kalkulator"
        actionLabel="Buka Kalkulator Biaya"
      />

      <section className="py-12 sm:py-16 bg-rindang-50 min-h-[65vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div
            id="rekomendasi-ai"
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-6">
              <RecommendationProfileForm
                initialProfile={lastSubmittedProfile}
                isLoading={isLoadingRec}
                onSubmit={(profile) => void fetchRecommendation(profile)}
              />
            </div>

            <div className="lg:col-span-6 space-y-5">
              <RecommendationList
                recommendation={recommendation}
                errorMessage={recError}
                isLoading={isLoadingRec}
                onSelectRoom={handleCalculateRoom}
                onViewDetail={(roomId) => openDetail(roomId)}
                onBookRoom={(roomId) => openBooking({ roomId })}
                onRetry={() => void fetchRecommendation(lastSubmittedProfile)}
              />

              <div className="bg-white border border-rindang-900/10 rounded-3xl p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-rindang-100 text-rindang-900 flex items-center justify-center shrink-0">
                    <BedDouble className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-rindang-900">
                      Ingin Bandingkan Seluruh Spesifikasi?
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                      Lihat galeri foto, nomor unit tersedia, dan matriks
                      fasilitas Ekonomi, Deluxe, serta Exclusive secara lengkap.
                    </p>
                  </div>
                </div>

                <Link
                  to="/kamar"
                  className="group inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-900 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Lihat Katalog</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
