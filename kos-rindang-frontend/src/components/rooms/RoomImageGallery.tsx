import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import {
  getRoomFallbackGallery,
  getRoomFallbackImageSrc,
} from '../../utils/image/index.ts'

interface RoomImageGalleryProps {
  roomName: string
  images: string[]
  badges?: ReactNode
  onClose: () => void
}

export function RoomImageGallery({
  roomName,
  images,
  badges,
  onClose,
}: RoomImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({})

  const fallbackGallery = getRoomFallbackGallery(roomName, 'Detail Kamar')
  const safeImages = images.length > 0 ? images : fallbackGallery
  const total = safeImages.length
  const boundedIndex = activeIndex >= total ? 0 : activeIndex

  const resolveDisplayUrl = (rawUrl: string, index: number): string => {
    if (!failedUrls[rawUrl]) return rawUrl
    if (fallbackGallery.length > 1) {
      return fallbackGallery[index % fallbackGallery.length]
    }
    return getRoomFallbackImageSrc(roomName, `Foto ${index + 1}`)
  }

  const activeUrl = resolveDisplayUrl(safeImages[boundedIndex], boundedIndex)

  const handlePrev = () => {
    if (total <= 1) return
    setActiveIndex((prev) => (prev - 1 + total) % total)
  }

  const handleNext = () => {
    if (total <= 1) return
    setActiveIndex((prev) => (prev + 1) % total)
  }

  useEffect(() => {
    if (total <= 1) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setActiveIndex((prev) => (prev - 1 + total) % total)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        setActiveIndex((prev) => (prev + 1) % total)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [total])

  const markFailedUrl = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }))
  }

  return (
    <div className="shrink-0 bg-rindang-50/70 border-b border-rindang-900/10">
      <div className="relative h-64 sm:h-80 lg:h-[340px] w-full bg-rindang-950 overflow-hidden select-none">
        <img
          src={activeUrl}
          alt={`${roomName} foto ${boundedIndex + 1} dari ${total}`}
          onError={() => markFailedUrl(safeImages[boundedIndex])}
          className="w-full h-full object-cover"
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-rindang-950/75 via-transparent to-rindang-950/30" />

        <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-2">
          {total > 1 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rindang-950/75 backdrop-blur-sm text-white text-[11px] font-semibold shadow-sm">
              <Images className="w-3.5 h-3.5 text-coklat-emas" />
              <span>
                {boundedIndex + 1} / {total} Foto
              </span>
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/95 text-rindang-900 flex items-center justify-center shadow hover:bg-coklat-muda hover:text-white transition-colors cursor-pointer"
            aria-label="Tutup detail kamar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-rindang-900 flex items-center justify-center shadow-md hover:bg-coklat-muda hover:text-white transition-colors cursor-pointer"
              aria-label="Foto sebelumnya"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-rindang-900 flex items-center justify-center shadow-md hover:bg-coklat-muda hover:text-white transition-colors cursor-pointer"
              aria-label="Foto berikutnya"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {badges && (
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2">
            {badges}
          </div>
        )}
      </div>

      {total > 1 && (
        <div
          role="region"
          aria-label={`Galeri foto ${roomName}`}
          className="px-5 py-3 flex items-center gap-2.5 overflow-x-auto"
        >
          {safeImages.map((rawUrl, index) => {
            const thumbSrc = resolveDisplayUrl(rawUrl, index)
            const isActive = index === boundedIndex

            return (
              <button
                key={`${rawUrl}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Lihat foto ${index + 1} dari ${total}`}
                aria-current={isActive ? 'true' : undefined}
                className={`relative w-20 h-14 sm:w-24 sm:h-15 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                  isActive
                    ? 'border-coklat-tua ring-2 ring-coklat-emas/50 shadow-sm opacity-100 scale-[1.02]'
                    : 'border-transparent opacity-65 hover:opacity-100 hover:border-rindang-900/20'
                }`}
              >
                <img
                  src={thumbSrc}
                  alt={`${roomName} thumbnail ${index + 1}`}
                  onError={() => markFailedUrl(rawUrl)}
                  className="w-full h-full object-cover"
                />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
