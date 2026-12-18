import { Calculator, Check, DoorOpen, Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBookingStore } from '../../stores/useBookingStore.ts'
import { useRoomStore } from '../../stores/useRoomStore.ts'
import { formatRupiah } from '../../utils/formatters.ts'
import { resolveRoomGalleryImages } from '../../utils/image/index.ts'
import { UNIT_AVAILABILITY_META } from '../../utils/roomUnitStatus.ts'
import { RoomImageGallery } from '../rooms/RoomImageGallery.tsx'
import { Modal } from '../ui/Modal.tsx'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface RoomDetailModalContentProps {
  roomId: string
  onClose: () => void
}

function RoomDetailModalContent({
  roomId,
  onClose,
}: RoomDetailModalContentProps) {
  const navigate = useNavigate()
  const openBooking = useBookingStore((state) => state.openBooking)
  const {
    detailRoomId,
    detailRoom,
    detailUnits,
    isLoadingDetail,
    detailError,
    fetchRoomDetailModal,
  } = useRoomStore()

  useEffect(() => {
    void fetchRoomDetailModal(roomId)
  }, [roomId, fetchRoomDetailModal])

  const isLoading = isLoadingDetail || detailRoomId !== roomId
  const room = detailRoomId === roomId ? detailRoom : null
  const units = detailRoomId === roomId ? detailUnits : null
  const errorMessage = detailRoomId === roomId ? detailError : null

  if (isLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-3 text-rindang-900">
        <Loader2 className="w-7 h-7 animate-spin text-coklat-tua" />
        <p className="text-xs font-semibold text-ink-muted">
          Memuat detail tipe kamar...
        </p>
      </div>
    )
  }

  if (errorMessage || !room) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-rose-600">
          {errorMessage || 'Detail kamar tidak tersedia.'}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-50 cursor-pointer"
        >
          Tutup
        </button>
      </div>
    )
  }

  const galleryImages = resolveRoomGalleryImages(room)

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <RoomImageGallery
          key={room.id}
          roomName={room.name}
          images={galleryImages}
          onClose={onClose}
        />

        <div className="p-6 space-y-5">
          <div className="rounded-2xl bg-rindang-50/70 border border-rindang-900/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
                DETAIL TIPE KAMAR
              </p>
              <h3
                id="room-detail-modal-title"
                className="font-display text-2xl font-extrabold text-rindang-900 mt-0.5"
              >
                {room.name}
              </h3>
              <p className="text-xs text-ink-muted mt-1">
                Total {room.total_units} unit ·{' '}
                <span
                  className={`font-bold ${
                    room.available_stock > 0
                      ? 'text-emerald-700'
                      : 'text-rose-600'
                  }`}
                >
                  {room.available_stock > 0
                    ? `Tersedia ${room.available_stock} Unit`
                    : 'Sedang Penuh / Dipesan'}
                </span>
                {room.soft_held_units > 0 && (
                  <>
                    {' · '}
                    <span className="font-semibold text-amber-700">
                      {room.soft_held_units} Dalam Pemesanan
                    </span>
                  </>
                )}
              </p>
            </div>
            <div className="sm:text-right shrink-0">
              <p className="text-[11px] font-medium text-ink-muted">
                Tarif Sewa Bulanan
              </p>
              <p className="font-display text-2xl font-extrabold text-coklat-tua">
                {formatRupiah(room.monthly_price)}
                <span className="text-xs font-semibold text-ink-muted">
                  {' '}
                  /bln
                </span>
              </p>
            </div>
          </div>

          {room.description?.trim() && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Deskripsi Hunian
              </h4>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                {room.description}
              </p>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Fasilitas Lengkap ({room.facilities.length})
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {room.facilities.map((facility) => (
                <div
                  key={facility}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-coklat-soft/75 border border-rindang-900/5 text-xs font-medium text-rindang-900"
                >
                  <Check className="w-3.5 h-3.5 text-coklat-tua shrink-0" />
                  <span className="leading-snug">{facility}</span>
                </div>
              ))}
            </div>
          </div>

          {units && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-400">
                  <DoorOpen className="w-3.5 h-3.5 text-coklat-tua" />
                  <span>Daftar Unit Kamar ({units.length})</span>
                </h4>
                <span className="text-[11px] text-ink-muted">
                  Klik unit tersedia untuk langsung booking
                </span>
              </div>

              {units.length === 0 ? (
                <p className="text-xs text-ink-muted bg-rindang-50 border border-rindang-900/10 rounded-xl px-3.5 py-2.5">
                  Belum ada unit aktif yang tersedia untuk tipe kamar ini.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {units.map((unit) => {
                    const meta = UNIT_AVAILABILITY_META[unit.availability]
                    const isAvailable = unit.availability === 'available'

                    return isAvailable ? (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() =>
                          openBooking({ roomId: room.id, unitId: unit.id })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rindang-50 border border-rindang-700/30 hover:bg-rindang-100 hover:border-rindang-900/50 text-xs font-bold text-rindang-900 transition-colors cursor-pointer"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${meta.dotClass}`}
                        />
                        <span className="font-mono">{unit.code}</span>
                        <span className="text-[10px] font-semibold text-emerald-700">
                          {meta.shortLabel}
                        </span>
                      </button>
                    ) : (
                      <span
                        key={unit.id}
                        className="inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-ink-muted"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${meta.dotClass}`}
                        />
                        <span className="font-mono text-rindang-900/70">
                          {unit.code}
                        </span>
                        <span className={`text-[11px] font-bold ${meta.badgeClass}`}>
                          {meta.shortLabel}
                        </span>
                      </span>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 px-6 py-4 bg-white border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-ink-muted hidden sm:block">
          Klik tombol di samping untuk estimasi biaya tambahan atau booking langsung.
        </p>
        <div className="flex flex-wrap items-center justify-end gap-2.5 ml-auto">
          <button
            type="button"
            onClick={() => {
              onClose()
              navigate(`/kalkulator?room=${encodeURIComponent(room.id)}`)
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-100 transition-colors cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Hitung di Kalkulator</span>
          </button>

          <ShinyButton
            disabled={room.available_stock <= 0}
            onClick={() => openBooking({ roomId: room.id })}
          >
            Booking Mandiri
          </ShinyButton>
        </div>
      </div>
    </>
  )
}

export function RoomDetailModal() {
  const { detailRoomId, closeDetail } = useBookingStore()

  return (
    <Modal
      isOpen={Boolean(detailRoomId)}
      onClose={closeDetail}
      labelledBy="room-detail-modal-title"
      maxWidthClass="max-w-3xl"
    >
      {detailRoomId && (
        <RoomDetailModalContent
          key={detailRoomId}
          roomId={detailRoomId}
          onClose={closeDetail}
        />
      )}
    </Modal>
  )
}
