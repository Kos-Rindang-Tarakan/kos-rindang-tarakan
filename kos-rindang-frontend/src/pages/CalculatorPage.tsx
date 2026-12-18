import { ArrowRight, Compass } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalculatorForm } from '../components/calculator/CalculatorForm.tsx'
import { EstimateSummaryCard } from '../components/calculator/EstimateSummaryCard.tsx'
import { PublicPageHeader } from '../components/layout/PublicPageHeader.tsx'
import { useBookingStore } from '../stores/useBookingStore.ts'
import { useCalculatorStore } from '../stores/useCalculatorStore.ts'
import { useRoomStore } from '../stores/useRoomStore.ts'
import { useToastStore } from '../stores/useToastStore.ts'

export function CalculatorPage() {
  const [searchParams] = useSearchParams()
  const { rooms, addons } = useRoomStore()
  const openBooking = useBookingStore((state) => state.openBooking)
  const showToast = useToastStore((state) => state.showToast)
  const {
    durationMonths,
    selectedAddonIds,
    selectedDailyAddons,
    calcResult,
    calcError,
    isCalculating,
    setDurationMonths,
    toggleAddon,
    toggleDailyAddon,
    updateDailyAddon,
    calculateEstimate,
  } = useCalculatorStore()

  const roomParam = searchParams.get('room') || ''
  const [roomSelection, setRoomSelection] = useState<{
    param: string
    id: string
  } | null>(null)

  const roomOverrideId =
    roomSelection && roomSelection.param === roomParam
      ? roomSelection.id
      : roomParam

  const selectedRoomId =
    roomOverrideId && rooms.some((room) => room.id === roomOverrideId)
      ? roomOverrideId
      : rooms[1]?.id || rooms[0]?.id || ''

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId)
  const isDurationValid =
    Number.isInteger(durationMonths) && durationMonths >= 1 && durationMonths <= 24

  const addonsKey = selectedAddonIds.join(',')
  const dailyAddonsKey = selectedDailyAddons
    .map((item) => `${item.addon_id}:${item.estimated_days}:${item.quantity}`)
    .join(',')

  useEffect(() => {
    if (!selectedRoomId || !isDurationValid) return

    const timer = window.setTimeout(() => {
      void calculateEstimate({
        room_id: selectedRoomId,
        duration_months: durationMonths,
        addon_ids: selectedAddonIds,
        daily_addons: selectedDailyAddons,
      })
    }, 120)

    return () => {
      window.clearTimeout(timer)
    }
  }, [
    selectedRoomId,
    durationMonths,
    isDurationValid,
    addonsKey,
    dailyAddonsKey,
    selectedAddonIds,
    selectedDailyAddons,
    calculateEstimate,
  ])

  const handleSelectRoomId = (roomId: string) => {
    setRoomSelection({ param: roomParam, id: roomId })
  }

  const handleBookNow = () => {
    if (!isDurationValid || !selectedRoomId) {
      showToast(
        'Durasi sewa harus bilangan bulat antara 1 hingga 24 bulan.',
        'error',
      )
      return
    }
    openBooking({
      roomId: selectedRoomId,
      durationMonths,
      addonIds: selectedAddonIds,
      dailyAddons: selectedDailyAddons,
    })
  }

  return (
    <>
      <PublicPageHeader
        eyebrow="KALKULATOR BIAYA SEWA"
        title="Simulasi Estimasi Biaya Sewa Kamar"
        description="Hitung total biaya sewa 1–24 bulan lengkap dengan pilihan fasilitas tambahan bulanan maupun harian secara transparan."
        actionTo="/kamar"
        actionLabel="Lihat Katalog & Bandingkan"
      />

      <section className="py-12 sm:py-16 bg-rindang-50 min-h-[65vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div
            id="kalkulator-biaya"
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-6">
              <CalculatorForm
                rooms={rooms}
                addons={addons}
                selectedRoomId={selectedRoomId}
                durationMonths={durationMonths}
                isDurationValid={isDurationValid}
                selectedAddonIds={selectedAddonIds}
                selectedDailyAddons={selectedDailyAddons}
                onRoomChange={handleSelectRoomId}
                onDurationChange={setDurationMonths}
                onToggleAddon={toggleAddon}
                onToggleDailyAddon={toggleDailyAddon}
                onUpdateDailyAddon={updateDailyAddon}
              />
            </div>

            <div className="lg:col-span-6">
              <EstimateSummaryCard
                selectedRoom={selectedRoom}
                result={calcResult}
                errorMessage={calcError}
                isCalculating={isCalculating}
                isDurationValid={isDurationValid}
                onBookNow={handleBookNow}
              />
            </div>
          </div>

          <div className="bg-white border border-rindang-900/10 rounded-3xl p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <span className="w-11 h-11 rounded-2xl bg-coklat-soft border border-coklat-muda/35 text-coklat-tua flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-extrabold text-rindang-900">
                  Masih Bingung Memilih Tipe Kamar yang Tepat?
                </p>
                <p className="text-xs sm:text-sm text-ink-muted mt-0.5 leading-relaxed">
                  Coba fitur Rekomendasi Kamar AI untuk melihat tipe kamar yang
                  paling cocok dengan pekerjaan, jarak kerja, dan kebutuhan
                  fasilitas Anda.
                </p>
              </div>
            </div>

            <Link
              to="/rekomendasi"
              className="btn-shiny-brown group inline-flex items-center justify-center whitespace-nowrap rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold shadow gap-2 shrink-0"
            >
              <span>Buka Rekomendasi Kamar</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
