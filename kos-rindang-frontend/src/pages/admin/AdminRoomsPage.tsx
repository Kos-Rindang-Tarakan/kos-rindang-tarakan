import {
  AlertCircle,
  BedDouble,
  DoorOpen,
  Images,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx'
import { ConfirmDialogModal } from '../../components/admin/ConfirmDialogModal.tsx'
import { RoomFormModal } from '../../components/admin/RoomFormModal.tsx'
import { RoomUnitsModal } from '../../components/admin/RoomUnitsModal.tsx'
import { ShinyButton } from '../../components/ui/ShinyButton.tsx'
import {
  RoomMediaPartialSaveError,
  useAdminMasterStore,
} from '../../stores/admin/useAdminMasterStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'
import type { RoomFormSubmitData } from '../../types/admin.ts'
import { ApiRequestError } from '../../types/api.ts'
import type { RoomDetail } from '../../types/room.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'
import { formatRupiah } from '../../utils/formatters.ts'
import {
  getRoomFallbackImageSrc,
  resolveRoomImageSrc,
} from '../../utils/image/index.ts'

export function AdminRoomsPage() {
  const {
    rooms,
    isLoadingRooms,
    roomsError,
    isSaving,
    fetchRooms,
    saveRoomWithMedia,
    removeRoom,
  } = useAdminMasterStore()
  const showToast = useToastStore((state) => state.showToast)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formSessionKey, setFormSessionKey] = useState(0)
  const [editingRoom, setEditingRoom] = useState<RoomDetail | null>(null)
  const [managingUnitsRoom, setManagingUnitsRoom] = useState<RoomDetail | null>(
    null,
  )
  const [deletingRoom, setDeletingRoom] = useState<RoomDetail | null>(null)
  const [failedThumbUrls, setFailedThumbUrls] = useState<Record<string, boolean>>({})

  useEffect(() => {
    void fetchRooms()
  }, [fetchRooms])

  const handleOpenCreate = () => {
    setEditingRoom(null)
    setFormSessionKey((prev) => prev + 1)
    setIsFormOpen(true)
  }

  const handleOpenEdit = (room: RoomDetail) => {
    setEditingRoom(room)
    setFormSessionKey((prev) => prev + 1)
    setIsFormOpen(true)
  }

  const handleSaveRoom = async (submitData: RoomFormSubmitData) => {
    const existingId = editingRoom?.id ?? null
    try {
      const saved = await saveRoomWithMedia(existingId, submitData)
      showToast(
        existingId
          ? `Data ${saved.name} berhasil diperbarui.`
          : `${saved.name} berhasil ditambahkan ke katalog.`,
      )
      setIsFormOpen(false)
      setEditingRoom(null)
    } catch (error) {
      if (error instanceof RoomMediaPartialSaveError && error.persistedRoom) {
        setEditingRoom(error.persistedRoom)
      }
      throw error
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingRoom) return
    try {
      await removeRoom(deletingRoom.id)
      showToast(`${deletingRoom.name} berhasil dihapus.`)
      setDeletingRoom(null)
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.status === 404 || error.code === 'ROOM_NOT_FOUND')
      ) {
        void fetchRooms({ force: true })
      }
      const message = formatUserFriendlyApiError(error, {
        fallbackMessage: 'Gagal menghapus tipe kamar.',
      })
      showToast(message, 'error')
      setDeletingRoom(null)
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="MASTER DATA"
        title="Manajemen Tipe Kamar"
        description="Tambah, perbarui tarif, kelola kapasitas total unit, dan atur fasilitas tipe kamar yang tampil pada katalog publik."
        actions={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isLoadingRooms}
              onClick={() => void fetchRooms({ force: true })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rindang-900/15 bg-white text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingRooms ? 'animate-spin' : ''}`}
              />
              <span>Muat Ulang</span>
            </button>
            <ShinyButton size="md" onClick={handleOpenCreate}>
              <Plus className="w-4 h-4" />
              <span>Tambah Tipe Kamar</span>
            </ShinyButton>
          </div>
        }
      />

      {isLoadingRooms && rooms.length === 0 ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
          <Loader2 className="w-5 h-5 animate-spin text-coklat-tua" />
          <span>Memuat master tipe kamar...</span>
        </div>
      ) : roomsError && rooms.length === 0 ? (
        <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6">
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 font-medium">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{roomsError}</p>
            </div>
            <button
              type="button"
              onClick={() => void fetchRooms({ force: true })}
              className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100/70 transition-colors cursor-pointer shrink-0 w-fit"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      ) : rooms.length === 0 ? (
        <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card py-14 px-6 text-center space-y-2">
          <BedDouble className="w-9 h-9 text-coklat-tua mx-auto" />
          <p className="font-display text-base font-bold text-rindang-900">
            Belum ada tipe kamar terdaftar
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {rooms.map((room) => {
            const resolvedThumb = resolveRoomImageSrc(
              room.thumbnail_key,
              room.name,
              'Thumbnail',
            )
            const displayThumb = failedThumbUrls[resolvedThumb]
              ? getRoomFallbackImageSrc(room.name, 'Thumbnail')
              : resolvedThumb

            return (
              <article
                key={room.id}
                className="bg-white rounded-3xl border border-rindang-900/10 shadow-card overflow-hidden flex flex-col"
              >
                <div className="relative h-44 bg-rindang-50">
                  <img
                    src={displayThumb}
                    alt={room.name}
                    onError={() =>
                      setFailedThumbUrls((prev) =>
                        prev[resolvedThumb]
                          ? prev
                          : { ...prev, [resolvedThumb]: true },
                      )
                    }
                    className="w-full h-full object-cover"
                  />
                  {room.gallery_keys.length > 0 && (
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rindang-950/75 text-white text-[10px] font-semibold">
                      <Images className="w-3 h-3 text-coklat-emas" />
                      <span>{room.gallery_keys.length} Galeri</span>
                    </span>
                  )}
                </div>

              <div className="p-5 flex-1 flex flex-col space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-rindang-900">
                      {room.name}
                    </h2>
                    <p className="text-[11px] text-ink-muted">
                      Total {room.total_units} unit ·{' '}
                      <span
                        className={`font-bold ${
                          room.available_stock > 0
                            ? 'text-emerald-700'
                            : 'text-rose-600'
                        }`}
                      >
                        {room.available_stock} Tersedia
                      </span>
                      {room.soft_held_units > 0 && (
                        <>
                          {' '}
                          ·{' '}
                          <span className="font-bold text-amber-700">
                            {room.soft_held_units} Dalam Pemesanan
                          </span>
                        </>
                      )}
                    </p>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      ID: <span className="font-mono">{room.id}</span>
                    </p>
                  </div>
                  <p className="font-display text-base font-extrabold text-coklat-tua shrink-0">
                    {formatRupiah(room.monthly_price)}
                    <span className="text-[10px] font-normal text-ink-muted">
                      /bln
                    </span>
                  </p>
                </div>

                {room.description && (
                  <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                    {room.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {room.facilities.slice(0, 5).map((facility) => (
                    <span
                      key={facility}
                      className="px-2.5 py-0.5 rounded-full bg-coklat-soft text-rindang-900 text-[11px] font-medium"
                    >
                      {facility}
                    </span>
                  ))}
                  {room.facilities.length > 5 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-rindang-100 text-rindang-900 text-[11px] font-semibold">
                      +{room.facilities.length - 5}
                    </span>
                  )}
                </div>

                <div className="mt-auto pt-4 border-t border-gray-100 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setManagingUnitsRoom(room)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rindang-50 border border-rindang-900/15 text-xs font-bold text-rindang-900 hover:bg-rindang-100 transition-colors cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-coklat-tua" />
                    <span>Kelola Unit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(room)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rindang-900/20 text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingRoom(room)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
              </article>
            )
          })}
        </div>
      )}

      <RoomFormModal
        isOpen={isFormOpen}
        sessionKey={formSessionKey}
        editingRoom={editingRoom}
        isSaving={isSaving}
        onSubmit={handleSaveRoom}
        onClose={() => {
          setIsFormOpen(false)
          setEditingRoom(null)
        }}
      />

      <RoomUnitsModal
        room={managingUnitsRoom}
        onNotify={(message, tone) => showToast(message, tone)}
        onClose={() => setManagingUnitsRoom(null)}
      />

      <ConfirmDialogModal
        isOpen={Boolean(deletingRoom)}
        title={`Hapus ${deletingRoom?.name ?? 'Tipe Kamar'}?`}
        description="Tipe kamar akan dihapus permanen dari katalog. Penghapusan akan ditolak jika masih terdapat booking aktif pada tipe kamar ini."
        confirmLabel="Hapus Tipe Kamar"
        tone="danger"
        isSubmitting={isSaving}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeletingRoom(null)}
      />
    </div>
  )
}
