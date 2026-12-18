import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { RoomMediaDraftItem } from '../../types/admin.ts'
import {
  convertImageToWebp,
  formatImageSize,
  getRoomFallbackImageSrc,
  resolveRoomImageSrc,
} from '../../utils/image/index.ts'

interface RoomImageUploaderProps {
  roomNameHint: string
  thumbnailItem: RoomMediaDraftItem | null
  galleryItems: RoomMediaDraftItem[]
  disabled: boolean
  onThumbnailChange: (nextItem: RoomMediaDraftItem | null) => void
  onGalleryChange: (nextItems: RoomMediaDraftItem[]) => void
  onPreparingChange: (isPreparing: boolean) => void
  onError: (message: string | null) => void
}

function formatConversionError(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message
  return 'Gagal membaca atau mengonversi file gambar ke format WebP.'
}

export function RoomImageUploader({
  roomNameHint,
  thumbnailItem,
  galleryItems,
  disabled,
  onThumbnailChange,
  onGalleryChange,
  onPreparingChange,
  onError,
}: RoomImageUploaderProps) {
  const thumbInputRef = useRef<HTMLInputElement | null>(null)
  const galleryInputRef = useRef<HTMLInputElement | null>(null)
  const blobUrlsRef = useRef<string[]>([])

  const [isConvertingThumb, setIsConvertingThumb] = useState(false)
  const [galleryProgress, setGalleryProgress] = useState<{
    current: number
    total: number
  } | null>(null)
  const [failedPreviewUrls, setFailedPreviewUrls] = useState<
    Record<string, boolean>
  >({})
  const [showManualKeys, setShowManualKeys] = useState(false)

  useEffect(() => {
    const urls = blobUrlsRef.current
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url)
      }
    }
  }, [])

  const isBusy = disabled || isConvertingThumb || galleryProgress !== null

  const convertToDraftItem = async (file: File): Promise<RoomMediaDraftItem> => {
    const converted = await convertImageToWebp(file)
    if (converted.previewUrl.startsWith('blob:')) {
      blobUrlsRef.current.push(converted.previewUrl)
    }
    return {
      id: `pending_${crypto.randomUUID()}`,
      pendingWebp: converted,
    }
  }

  const getDisplaySrc = (item: RoomMediaDraftItem, label = 'Preview'): string => {
    if (item.pendingWebp) {
      return item.pendingWebp.previewUrl
    }
    const resolved = resolveRoomImageSrc(item.key, roomNameHint, label)
    if (failedPreviewUrls[resolved]) {
      return getRoomFallbackImageSrc(roomNameHint, label)
    }
    return resolved
  }

  const markPreviewFailed = (item: RoomMediaDraftItem, label = 'Preview') => {
    if (!item.key) return
    const resolved = resolveRoomImageSrc(item.key, roomNameHint, label)
    setFailedPreviewUrls((prev) =>
      prev[resolved] ? prev : { ...prev, [resolved]: true },
    )
  }

  const handleThumbSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    onError(null)
    setIsConvertingThumb(true)
    onPreparingChange(true)

    try {
      const item = await convertToDraftItem(file)
      onThumbnailChange(item)
    } catch (error) {
      onError(formatConversionError(error))
    } finally {
      setIsConvertingThumb(false)
      onPreparingChange(false)
    }
  }

  const handleGallerySelected = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return

    onError(null)
    onPreparingChange(true)
    const nextItems = [...galleryItems]

    try {
      for (let index = 0; index < files.length; index++) {
        setGalleryProgress({ current: index + 1, total: files.length })
        const item = await convertToDraftItem(files[index])
        nextItems.push(item)
        onGalleryChange([...nextItems])
      }
    } catch (error) {
      onError(formatConversionError(error))
    } finally {
      setGalleryProgress(null)
      onPreparingChange(false)
    }
  }

  const handleMoveGalleryItem = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= galleryItems.length) return
    const copy = [...galleryItems]
    const temp = copy[index]
    copy[index] = copy[target]
    copy[target] = temp
    onGalleryChange(copy)
  }

  const handlePromoteToThumbnail = (targetItem: RoomMediaDraftItem) => {
    const nextGallery = galleryItems.filter((item) => item.id !== targetItem.id)
    if (thumbnailItem && thumbnailItem.id !== targetItem.id) {
      nextGallery.unshift(thumbnailItem)
    }
    onThumbnailChange(targetItem)
    onGalleryChange(nextGallery)
  }

  const savedGalleryKeys = galleryItems
    .map((item) => item.key?.trim() || '')
    .filter(Boolean)

  return (
    <div className="space-y-4 rounded-2xl bg-rindang-50/70 border border-rindang-900/10 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-rindang-900">
            Foto Kamar (Otomatis Konversi ke WebP)
          </p>
          <p className="text-[11px] text-ink-muted">
            Foto JPG, PNG, atau WebP dikonversi otomatis ke{' '}
            <code className="font-mono text-rindang-900">.webp</code> di browser
            dan diunggah ke folder <code className="font-mono">rooms/&lt;room_id&gt;/</code>{' '}
            saat kamar disimpan.
          </p>
        </div>
      </div>

      {/* Foto Utama */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-gray-700">
            Foto Utama (Thumbnail)
          </span>
          <div className="flex items-center gap-2">
            {thumbnailItem && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onThumbnailChange(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3 h-3" />
                <span>Hapus</span>
              </button>
            )}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => thumbInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rindang-900 text-coklat-emas text-[11px] font-bold hover:bg-rindang-800 cursor-pointer disabled:opacity-50"
            >
              {isConvertingThumb ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>
                {isConvertingThumb
                  ? 'Mengonversi WebP...'
                  : thumbnailItem
                    ? 'Ganti Foto Utama'
                    : 'Unggah Foto Utama'}
              </span>
            </button>
          </div>
        </div>

        <input
          ref={thumbInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp"
          disabled={isBusy}
          onChange={handleThumbSelected}
          className="hidden"
        />

        {thumbnailItem ? (
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-rindang-900/10">
            <img
              src={getDisplaySrc(thumbnailItem, 'Foto Utama')}
              alt={`Thumbnail ${roomNameHint || 'Kamar'}`}
              onError={() => markPreviewFailed(thumbnailItem, 'Foto Utama')}
              className="w-24 h-16 rounded-lg object-cover bg-rindang-50 shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              {thumbnailItem.pendingWebp ? (
                <>
                  <p className="text-[11px] font-mono text-rindang-900 truncate">
                    {thumbnailItem.pendingWebp.file.name}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-700">
                    Siap diunggah (WebP:{' '}
                    {formatImageSize(thumbnailItem.pendingWebp.originalSizeBytes)}{' '}
                    -&gt;{' '}
                    {formatImageSize(thumbnailItem.pendingWebp.convertedSizeBytes)}
                    )
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[11px] font-mono text-rindang-900 truncate">
                    {thumbnailItem.key}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    Tersimpan sebagai foto utama katalog
                  </p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-xl border border-dashed border-rindang-900/20 bg-white/60 text-[11px] text-ink-muted">
            Belum ada foto utama khusus — katalog menampilkan placeholder otomatis
            (atau foto lokal saat mode mock aktif).
          </div>
        )}
      </div>

      {/* Multi-Foto Galeri */}
      <div className="space-y-2.5 pt-2 border-t border-rindang-900/10">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-gray-700">
            Galeri Foto Tambahan ({galleryItems.length})
          </span>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => galleryInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rindang-900/20 bg-white text-[11px] font-bold text-rindang-900 hover:bg-rindang-100 cursor-pointer disabled:opacity-50"
          >
            {galleryProgress ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5 text-coklat-tua" />
            )}
            <span>
              {galleryProgress
                ? `Mengonversi ${galleryProgress.current}/${galleryProgress.total}...`
                : 'Tambah Foto Galeri'}
            </span>
          </button>
        </div>

        <input
          ref={galleryInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp"
          disabled={isBusy}
          onChange={handleGallerySelected}
          className="hidden"
        />

        {galleryItems.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {galleryItems.map((item, index) => (
              <div
                key={item.id}
                className="rounded-xl bg-white border border-rindang-900/10 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-rindang-100">
                  <img
                    src={getDisplaySrc(item, `Galeri ${index + 1}`)}
                    alt={`Galeri ${index + 1}`}
                    onError={() => markPreviewFailed(item, `Galeri ${index + 1}`)}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-rindang-950/75 text-white text-[10px] font-bold">
                    #{index + 1}
                  </span>
                </div>

                <div className="p-2 space-y-1.5">
                  {item.pendingWebp ? (
                    <p className="text-[10px] font-semibold text-emerald-700 truncate">
                      Antrean WebP{' '}
                      {formatImageSize(item.pendingWebp.convertedSizeBytes)}
                    </p>
                  ) : (
                    <p className="text-[10px] font-medium text-ink-muted truncate">
                      Tersimpan di S3
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy || index === 0}
                        onClick={() => handleMoveGalleryItem(index, -1)}
                        title="Geser ke kiri"
                        aria-label={`Geser foto ${index + 1} ke kiri`}
                        className="p-1 rounded border border-gray-200 text-gray-600 hover:bg-rindang-50 disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || index === galleryItems.length - 1}
                        onClick={() => handleMoveGalleryItem(index, 1)}
                        title="Geser ke kanan"
                        aria-label={`Geser foto ${index + 1} ke kanan`}
                        className="p-1 rounded border border-gray-200 text-gray-600 hover:bg-rindang-50 disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePromoteToThumbnail(item)}
                        title="Jadikan Foto Utama"
                        aria-label={`Jadikan foto ${index + 1} sebagai thumbnail`}
                        className="p-1 rounded border border-coklat-emas/40 bg-coklat-soft text-coklat-tua hover:bg-coklat-muda hover:text-white disabled:opacity-40 cursor-pointer"
                      >
                        <Star className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          onGalleryChange(
                            galleryItems.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          )
                        }
                        title="Hapus dari galeri"
                        aria-label={`Hapus foto galeri ${index + 1}`}
                        className="p-1 rounded border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-ink-muted">
            Belum ada foto galeri tambahan. Unggah beberapa foto sekaligus untuk
            ditampilkan pada slider pop-up detail kamar.
          </p>
        )}
      </div>

      {/* Opsi Teknis Object Key Manual */}
      <div className="pt-2 border-t border-rindang-900/10">
        <button
          type="button"
          onClick={() => setShowManualKeys((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-rindang-900 cursor-pointer"
        >
          <span>Atur Object Key / URL Manual (Opsional)</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              showManualKeys ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showManualKeys && (
          <div className="mt-2.5 space-y-2.5">
            <div>
              <label
                htmlFor="roomFormThumb"
                className="block text-[11px] font-semibold text-gray-700 mb-1"
              >
                Object Key / URL Foto Utama (`thumbnail_key`)
              </label>
              <input
                id="roomFormThumb"
                type="text"
                disabled={isBusy}
                value={thumbnailItem?.key ?? ''}
                onChange={(event) => {
                  const clean = event.target.value.trim()
                  onThumbnailChange(clean ? { id: clean, key: clean } : null)
                }}
                placeholder="rooms/<room-id>/uuid.webp atau https://..."
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-mono focus:outline-none focus:border-coklat-muda disabled:opacity-50"
              />
            </div>

            <div>
              <label
                htmlFor="roomFormGallery"
                className="block text-[11px] font-semibold text-gray-700 mb-1"
              >
                Daftar Object Key Galeri Tersimpan (`gallery_keys`, 1 per baris)
              </label>
              <textarea
                id="roomFormGallery"
                rows={2}
                disabled={isBusy}
                value={savedGalleryKeys.join('\n')}
                onChange={(event) => {
                  const manualItems = event.target.value
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((key) => ({ id: key, key }))
                  const pendingOnly = galleryItems.filter(
                    (item) => Boolean(item.pendingWebp) && !item.key,
                  )
                  onGalleryChange([...manualItems, ...pendingOnly])
                }}
                placeholder="rooms/<room-id>/uuid-1.webp"
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-mono focus:outline-none focus:border-coklat-muda resize-none disabled:opacity-50"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
