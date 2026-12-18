import { Loader2, Plus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { RoomMediaPartialSaveError } from '../../stores/admin/useAdminMasterStore.ts'
import type {
  RoomFormSubmitData,
  RoomMediaDraftItem,
} from '../../types/admin.ts'
import type { RoomDetail } from '../../types/room.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'
import { Modal } from '../ui/Modal.tsx'
import { ShinyButton } from '../ui/ShinyButton.tsx'
import { RoomImageUploader } from './RoomImageUploader.tsx'

interface RoomFormModalProps {
  isOpen: boolean
  sessionKey: number
  editingRoom: RoomDetail | null
  isSaving: boolean
  onSubmit: (data: RoomFormSubmitData) => Promise<void>
  onClose: () => void
}

function formatRoomSubmitError(error: unknown): string {
  return formatUserFriendlyApiError(error, {
    fallbackMessage: 'Gagal menyimpan data tipe kamar.',
    statusMessages: {
      503: 'Layanan penyimpanan gambar sedang tidak tersedia. Silakan coba lagi beberapa saat.',
    },
  })
}

function RoomFormModalContent({
  editingRoom,
  isSaving,
  isPreparingImage,
  onPreparingChange,
  onSubmit,
  onClose,
}: {
  editingRoom: RoomDetail | null
  isSaving: boolean
  isPreparingImage: boolean
  onPreparingChange: (isPreparing: boolean) => void
  onSubmit: (data: RoomFormSubmitData) => Promise<void>
  onClose: () => void
}) {
  const [name, setName] = useState(editingRoom?.name ?? '')
  const [description, setDescription] = useState(editingRoom?.description ?? '')
  const [monthlyPriceInput, setMonthlyPriceInput] = useState(
    String(editingRoom?.monthly_price ?? 1250000),
  )
  const [facilities, setFacilities] = useState<string[]>(
    editingRoom?.facilities ?? ['AC', 'WiFi gratis', 'Kamar mandi dalam'],
  )
  const [facilityInput, setFacilityInput] = useState('')
  const [thumbnailItem, setThumbnailItem] = useState<RoomMediaDraftItem | null>(
    () => {
      const clean = editingRoom?.thumbnail_key?.trim()
      return clean ? { id: clean, key: clean } : null
    },
  )
  const [galleryItems, setGalleryItems] = useState<RoomMediaDraftItem[]>(() =>
    (editingRoom?.gallery_keys ?? [])
      .map((item) => item.trim())
      .filter(Boolean)
      .map((key, index) => ({ id: `${key}_${index}`, key })),
  )
  const [saveProgressText, setSaveProgressText] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const addFacility = () => {
    const clean = facilityInput.trim()
    if (!clean) return
    if (!facilities.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setFacilities((prev) => [...prev, clean])
    }
    setFacilityInput('')
  }

  const removeFacility = (target: string) => {
    setFacilities((prev) => prev.filter((item) => item !== target))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSaving || isPreparingImage) return
    setErrorMessage(null)

    const cleanName = name.trim()
    const parsedPrice = Number(monthlyPriceInput)

    if (!cleanName) {
      setErrorMessage('Nama tipe kamar wajib diisi.')
      return
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice <= 0) {
      setErrorMessage('Tarif bulanan harus berupa bilangan bulat lebih dari Rp 0.')
      return
    }

    const pendingFacility = facilityInput.trim()
    const nextFacilities =
      pendingFacility &&
      !facilities.some(
        (item) => item.toLowerCase() === pendingFacility.toLowerCase(),
      )
        ? [...facilities, pendingFacility]
        : facilities

    if (pendingFacility) {
      setFacilities(nextFacilities)
      setFacilityInput('')
    }

    const cleanDesc = description.trim()

    try {
      setSaveProgressText(null)
      await onSubmit({
        roomPayload: {
          name: cleanName,
          description: cleanDesc || null,
          monthly_price: parsedPrice,
          facilities: nextFacilities,
        },
        thumbnailItem,
        galleryItems,
        onProgress: setSaveProgressText,
      })
    } catch (error) {
      if (error instanceof RoomMediaPartialSaveError) {
        setThumbnailItem(error.thumbnailItem)
        setGalleryItems(error.galleryItems)
        setErrorMessage(error.message)
        return
      }
      setErrorMessage(formatRoomSubmitError(error))
    } finally {
      setSaveProgressText(null)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="p-6 overflow-y-auto space-y-4"
    >
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-100">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
            MASTER DATA KAMAR
          </p>
          <h3
            id="room-form-modal-title"
            className="font-display text-xl font-extrabold text-rindang-900 mt-0.5"
          >
            {editingRoom ? `Edit ${editingRoom.name}` : 'Tambah Tipe Kamar Baru'}
          </h3>
        </div>
        <button
          type="button"
          disabled={isSaving || isPreparingImage}
          onClick={onClose}
          className="p-1.5 rounded-lg text-gray-400 hover:text-rindang-900 hover:bg-gray-100 cursor-pointer disabled:opacity-40"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {errorMessage}
        </div>
      )}

      <div>
        <label
          htmlFor="roomFormName"
          className="block text-xs font-semibold text-gray-700 mb-1"
        >
          Nama Tipe Kamar
        </label>
        <input
          id="roomFormName"
          type="text"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Contoh: Tipe VIP Balkon"
          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
        />
      </div>

      <div>
        <label
          htmlFor="roomFormPrice"
          className="block text-xs font-semibold text-gray-700 mb-1"
        >
          Tarif Bulanan (Rp)
        </label>
        <input
          id="roomFormPrice"
          type="number"
          min={1}
          step={1}
          value={monthlyPriceInput}
          onChange={(event) => setMonthlyPriceInput(event.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
        />
        <p className="text-[11px] text-ink-muted mt-1.5">
          Nomor dan kapasitas unit fisik kamar dikelola terpisah melalui menu{' '}
          <strong className="text-rindang-900">Kelola Unit</strong>.
        </p>
      </div>

      <div>
        <label
          htmlFor="roomFormDesc"
          className="block text-xs font-semibold text-gray-700 mb-1"
        >
          Deskripsi Singkat{' '}
          <span className="font-normal text-ink-muted">(Opsional)</span>
        </label>
        <textarea
          id="roomFormDesc"
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Ringkasan keunggulan tipe kamar untuk pekerja kantoran..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda resize-none"
        />
      </div>

      <div>
        <label
          htmlFor="roomFormFacilityInput"
          className="block text-xs font-semibold text-gray-700 mb-1"
        >
          Daftar Fasilitas
        </label>
        <div className="flex gap-2">
          <input
            id="roomFormFacilityInput"
            type="text"
            value={facilityInput}
            onChange={(event) => setFacilityInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addFacility()
              }
            }}
            placeholder="Tambah fasilitas lalu tekan Enter..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-coklat-muda"
          />
          <button
            type="button"
            onClick={addFacility}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rindang-900 text-coklat-emas text-xs font-bold hover:bg-rindang-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah</span>
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {facilities.map((facility) => (
            <span
              key={facility}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-coklat-soft text-rindang-900 text-xs font-medium"
            >
              <span>{facility}</span>
              <button
                type="button"
                onClick={() => removeFacility(facility)}
                className="text-coklat-tua hover:text-rose-600 cursor-pointer"
                aria-label={`Hapus ${facility}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <RoomImageUploader
        roomNameHint={name || editingRoom?.name || ''}
        thumbnailItem={thumbnailItem}
        galleryItems={galleryItems}
        disabled={isSaving}
        onThumbnailChange={setThumbnailItem}
        onGalleryChange={setGalleryItems}
        onPreparingChange={onPreparingChange}
        onError={setErrorMessage}
      />

      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-gray-100">
        {saveProgressText ? (
          <p className="text-[11px] font-semibold text-coklat-tua">
            {saveProgressText}
          </p>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={isSaving || isPreparingImage}
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-40"
          >
            Batal
          </button>
          <ShinyButton
            type="submit"
            size="sm"
            disabled={isSaving || isPreparingImage}
          >
            {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {saveProgressText
                ? 'Menyimpan...'
                : editingRoom
                  ? 'Simpan Perubahan'
                  : 'Tambah Tipe Kamar'}
            </span>
          </ShinyButton>
        </div>
      </div>
    </form>
  )
}

export function RoomFormModal({
  isOpen,
  sessionKey,
  editingRoom,
  isSaving,
  onSubmit,
  onClose,
}: RoomFormModalProps) {
  const [isPreparingImage, setIsPreparingImage] = useState(false)

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSaving || isPreparingImage ? () => {} : onClose}
      labelledBy="room-form-modal-title"
      maxWidthClass="max-w-2xl"
    >
      {isOpen && (
        <RoomFormModalContent
          key={sessionKey}
          editingRoom={editingRoom}
          isSaving={isSaving}
          isPreparingImage={isPreparingImage}
          onPreparingChange={setIsPreparingImage}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}
