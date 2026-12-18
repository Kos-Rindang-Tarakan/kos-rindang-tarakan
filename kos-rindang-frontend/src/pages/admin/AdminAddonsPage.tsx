import {
  AlertCircle,
  Loader2,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { AddonFormModal } from '../../components/admin/AddonFormModal.tsx'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx'
import { ConfirmDialogModal } from '../../components/admin/ConfirmDialogModal.tsx'
import { ShinyButton } from '../../components/ui/ShinyButton.tsx'
import { useAdminMasterStore } from '../../stores/admin/useAdminMasterStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'
import type { AdminAddonPayload } from '../../types/admin.ts'
import { ApiRequestError } from '../../types/api.ts'
import type { Addon } from '../../types/room.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'
import {
  formatAddonPriceSuffix,
  formatAddonUnitLabel,
  formatRupiah,
} from '../../utils/formatters.ts'

export function AdminAddonsPage() {
  const {
    addons,
    isLoadingAddons,
    addonsError,
    isSaving,
    fetchAddons,
    addAddon,
    editAddon,
    removeAddon,
  } = useAdminMasterStore()
  const showToast = useToastStore((state) => state.showToast)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingAddon, setEditingAddon] = useState<Addon | null>(null)
  const [deletingAddon, setDeletingAddon] = useState<Addon | null>(null)

  useEffect(() => {
    void fetchAddons()
  }, [fetchAddons])

  const handleSaveAddon = async (payload: AdminAddonPayload) => {
    if (editingAddon) {
      await editAddon(editingAddon.id, payload)
      showToast(`Fasilitas "${payload.name}" berhasil diperbarui.`)
    } else {
      await addAddon(payload)
      showToast(`Fasilitas "${payload.name}" berhasil ditambahkan.`)
    }
    setIsFormOpen(false)
    setEditingAddon(null)
  }

  const handleConfirmDelete = async () => {
    if (!deletingAddon) return
    try {
      await removeAddon(deletingAddon.id)
      showToast(`Fasilitas "${deletingAddon.name}" berhasil dihapus.`)
      setDeletingAddon(null)
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.status === 404 || error.code === 'ADDON_NOT_FOUND')
      ) {
        void fetchAddons({ force: true })
      }
      const message = formatUserFriendlyApiError(error, {
        fallbackMessage: 'Gagal menghapus fasilitas tambahan.',
      })
      showToast(message, 'error')
      setDeletingAddon(null)
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="MASTER DATA"
        title="Fasilitas Tambahan (Add-ons)"
        description="Kelola daftar layanan tambahan bulanan maupun harian yang dapat dipilih calon penghuni pada kalkulator estimasi biaya dan formulir booking."
        actions={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isLoadingAddons}
              onClick={() => void fetchAddons({ force: true })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rindang-900/15 bg-white text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingAddons ? 'animate-spin' : ''}`}
              />
              <span>Muat Ulang</span>
            </button>
            <ShinyButton
              size="md"
              onClick={() => {
                setEditingAddon(null)
                setIsFormOpen(true)
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Fasilitas</span>
            </ShinyButton>
          </div>
        }
      />

      <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card overflow-hidden">
        {isLoadingAddons && addons.length === 0 ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
            <Loader2 className="w-5 h-5 animate-spin text-coklat-tua" />
            <span>Memuat daftar fasilitas tambahan...</span>
          </div>
        ) : addonsError && addons.length === 0 ? (
          <div className="p-6">
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 font-medium">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>{addonsError}</p>
              </div>
              <button
                type="button"
                onClick={() => void fetchAddons({ force: true })}
                className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100/70 transition-colors cursor-pointer shrink-0 w-fit"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        ) : addons.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <PackagePlus className="w-9 h-9 text-coklat-tua mx-auto" />
            <p className="font-display text-base font-bold text-rindang-900">
              Belum ada fasilitas tambahan
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[560px] text-xs">
              <thead className="bg-rindang-50 border-b border-rindang-900/10 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3.5 px-5">Nama Fasilitas Tambahan</th>
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Satuan</th>
                  <th className="py-3.5 px-4">Tarif</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {addons.map((addon) => (
                  <tr
                    key={addon.id}
                    className="hover:bg-rindang-50/60 transition-colors"
                  >
                    <td className="py-4 px-5 font-bold text-rindang-900 text-sm">
                      {addon.name}
                    </td>
                    <td className="py-4 px-4 font-mono text-ink-muted">
                      {addon.id}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`text-xs font-bold ${
                          addon.pricing_unit === 'DAY'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {formatAddonUnitLabel(addon.pricing_unit)}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-display font-extrabold text-sm text-coklat-tua">
                      {formatRupiah(addon.price)}
                      <span className="text-[11px] font-normal text-ink-muted">
                        {formatAddonPriceSuffix(addon.pricing_unit)}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAddon(addon)
                            setIsFormOpen(true)
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingAddon(addon)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddonFormModal
        isOpen={isFormOpen}
        editingAddon={editingAddon}
        isSaving={isSaving}
        onSubmit={handleSaveAddon}
        onClose={() => {
          setIsFormOpen(false)
          setEditingAddon(null)
        }}
      />

      <ConfirmDialogModal
        isOpen={Boolean(deletingAddon)}
        title={`Hapus "${deletingAddon?.name ?? 'Add-on'}"?`}
        description="Fasilitas tambahan ini akan dihapus dari pilihan kalkulator dan pemesanan."
        confirmLabel="Hapus Add-on"
        tone="danger"
        isSubmitting={isSaving}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeletingAddon(null)}
      />
    </div>
  )
}
