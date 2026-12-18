import { Loader2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { AdminAddonPayload } from '../../types/admin.ts'
import type { Addon, AddonPricingUnit } from '../../types/room.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'
import { Modal } from '../ui/Modal.tsx'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface AddonFormModalProps {
  isOpen: boolean
  editingAddon: Addon | null
  isSaving: boolean
  onSubmit: (payload: AdminAddonPayload) => Promise<void>
  onClose: () => void
}

function formatAddonSubmitError(error: unknown): string {
  return formatUserFriendlyApiError(error, {
    fallbackMessage: 'Gagal menyimpan fasilitas tambahan.',
  })
}

function AddonFormModalContent({
  editingAddon,
  isSaving,
  onSubmit,
  onClose,
}: {
  editingAddon: Addon | null
  isSaving: boolean
  onSubmit: (payload: AdminAddonPayload) => Promise<void>
  onClose: () => void
}) {
  const [name, setName] = useState(editingAddon?.name ?? '')
  const [pricingUnit, setPricingUnit] = useState<AddonPricingUnit>(
    editingAddon?.pricing_unit ?? 'MONTH',
  )
  const [priceInput, setPriceInput] = useState(
    String(editingAddon?.price ?? 20000),
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSaving) return
    setErrorMessage(null)

    const cleanName = name.trim()
    const parsedPrice = Number(priceInput)
    if (!cleanName) {
      setErrorMessage('Nama fasilitas tambahan wajib diisi.')
      return
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 1) {
      setErrorMessage('Tarif harus berupa bilangan bulat minimal Rp 1.')
      return
    }

    try {
      await onSubmit({
        name: cleanName,
        price: parsedPrice,
        pricing_unit: pricingUnit,
      })
    } catch (error) {
      setErrorMessage(formatAddonSubmitError(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-100">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
            MASTER DATA FASILITAS TAMBAHAN
          </p>
          <h3
            id="addon-form-modal-title"
            className="font-display text-xl font-extrabold text-rindang-900 mt-0.5"
          >
            {editingAddon
              ? 'Edit Fasilitas Tambahan'
              : 'Tambah Fasilitas Tambahan'}
          </h3>
        </div>
        <button
          type="button"
          disabled={isSaving}
          onClick={onClose}
          className="p-1.5 rounded-lg text-gray-400 hover:text-rindang-900 hover:bg-gray-100 cursor-pointer"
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
          htmlFor="addonFormName"
          className="block text-xs font-semibold text-gray-700 mb-1"
        >
          Nama Fasilitas Tambahan
        </label>
        <input
          id="addonFormName"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Contoh: Sewa Kulkas Mini (1 Pintu)"
          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
        />
      </div>

      <div>
        <span className="block text-xs font-semibold text-gray-700 mb-1.5">
          Satuan Tarif
        </span>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: 'MONTH', label: 'Per Bulan' },
              { value: 'DAY', label: 'Per Hari' },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setPricingUnit(option.value)}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                pricingUnit === option.value
                  ? 'bg-rindang-900 text-coklat-emas border-rindang-900'
                  : 'bg-rindang-50 text-rindang-900 border-gray-200 hover:border-coklat-muda'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="addonFormPrice"
          className="block text-xs font-semibold text-gray-700 mb-1"
        >
          {pricingUnit === 'DAY' ? 'Tarif per Hari (Rp)' : 'Tarif per Bulan (Rp)'}
        </label>
        <input
          id="addonFormPrice"
          type="number"
          min={1}
          step={1}
          value={priceInput}
          onChange={(event) => setPriceInput(event.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
        />
      </div>

      <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
        <button
          type="button"
          disabled={isSaving}
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
        >
          Batal
        </button>
        <ShinyButton type="submit" size="sm" disabled={isSaving}>
          {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{editingAddon ? 'Simpan Perubahan' : 'Tambah Add-on'}</span>
        </ShinyButton>
      </div>
    </form>
  )
}

export function AddonFormModal({
  isOpen,
  editingAddon,
  isSaving,
  onSubmit,
  onClose,
}: AddonFormModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={isSaving ? () => {} : onClose}
      labelledBy="addon-form-modal-title"
      maxWidthClass="max-w-md"
    >
      {isOpen && (
        <AddonFormModalContent
          key={editingAddon?.id ?? 'new-addon'}
          editingAddon={editingAddon}
          isSaving={isSaving}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}
