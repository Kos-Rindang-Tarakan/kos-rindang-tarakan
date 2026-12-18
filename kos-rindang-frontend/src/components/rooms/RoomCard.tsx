import { useState } from 'react'
import type { Room } from '../../types/room.ts'
import { formatRupiah } from '../../utils/formatters.ts'
import {
  getRoomFallbackImageSrc,
  resolveRoomImageSrc,
} from '../../utils/image/index.ts'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface RoomCardProps {
  room: Room
  onOpenDetail: (roomId: string) => void
  onOpenBooking: (roomId: string) => void
}

export function RoomCard({
  room,
  onOpenDetail,
  onOpenBooking,
}: RoomCardProps) {
  const isAvailable = room.available_stock > 0
  const resolvedSrc = resolveRoomImageSrc(
    room.thumbnail_key,
    room.name,
    'Kamar',
  )
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const imageSrc =
    failedSrc === resolvedSrc
      ? getRoomFallbackImageSrc(room.name, 'Kamar')
      : resolvedSrc

  return (
    <article className="group bg-white rounded-3xl border border-rindang-900/10 overflow-hidden shadow-card hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenDetail(room.id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onOpenDetail(room.id)
          }
        }}
        className="relative aspect-[4/3] overflow-hidden bg-gray-100 cursor-pointer"
      >
        <img
          src={imageSrc}
          alt={room.name}
          onError={() => setFailedSrc(resolvedSrc)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 mb-1">
          <span
            className={`font-bold ${
              isAvailable ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {isAvailable
              ? `Tersedia ${room.available_stock} Unit`
              : 'Sedang Penuh / Dipesan'}
          </span>
          <span>
            {room.total_units} unit · Dipesan:{' '}
            <strong className="text-amber-700">{room.soft_held_units}</strong>
          </span>
        </div>

        <h3
          onClick={() => onOpenDetail(room.id)}
          className="font-display text-xl font-extrabold text-rindang-900 cursor-pointer hover:text-coklat-tua transition-colors"
        >
          {room.name}
        </h3>

        <div className="mt-3.5 pt-3 border-t border-gray-100 flex flex-wrap gap-1.5 text-[11px] font-medium text-gray-600">
          {room.facilities.slice(0, 4).map((facility) => (
            <span
              key={facility}
              className="px-2.5 py-1 rounded-full bg-coklat-soft text-rindang-900"
            >
              {facility}
            </span>
          ))}
          {room.facilities.length > 4 && (
            <span className="px-2.5 py-1 rounded-full bg-rindang-100 text-rindang-900">
              +{room.facilities.length - 4} lainnya
            </span>
          )}
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <div>
            <span className="text-lg font-bold text-rindang-900">
              {formatRupiah(room.monthly_price)}
            </span>
            <span className="text-xs text-gray-500">/bulan</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenDetail(room.id)}
              className="px-3 py-2 rounded-lg border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-100 transition-colors cursor-pointer"
            >
              Detail
            </button>
            <ShinyButton
              size="sm"
              disabled={!isAvailable}
              onClick={() => onOpenBooking(room.id)}
            >
              Booking
            </ShinyButton>
          </div>
        </div>
      </div>
    </article>
  )
}
