import {
  AlertCircle,
  Check,
  DoorOpen,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useAdminMasterStore } from '../../stores/admin/useAdminMasterStore.ts'
import type { AdminRoomUnit, RoomUnitStatus } from '../../types/admin.ts'
import type { RoomDetail } from '../../types/room.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'
import {
  ROOM_UNIT_STATUS_META,
  UNIT_AVAILABILITY_META,
} from '../../utils/roomUnitStatus.ts'
import { Modal } from '../ui/Modal.tsx'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface RoomUnitsModalProps {
  room: RoomDetail | null
  onNotify: (message: string, tone?: 'success' | 'error') => void
  onClose: () => void
}

function formatUnitErrorMessage(error: unknown, fallback: string): string {
  return formatUserFriendlyApiError(error, { fallbackMessage: fallback })
}

function RoomUnitsModalContent({
  room,
  onNotify,
  onClose,
}: {
  room: RoomDetail
  onNotify: (message: string, tone?: 'success' | 'error') => void
  onClose: () => void
}) {
  const {
    roomUnitsByRoomId,
    loadingUnitsRoomId,
    unitsError,
    isSaving,
    fetchRoomUnits,
    addRoomUnit,
    editRoomUnit,
    removeRoomUnit,
  } = useAdminMasterStore()

  const [newCode, setNewCode] = useState('')
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null)
  const [editingCode, setEditingCode] = useState('')
  const [confirmDeleteUnitId, setConfirmDeleteUnitId] = useState<string | null>(
    null,
  )
  const [busyUnitId, setBusyUnitId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    void fetchRoomUnits(room.id).catch(() => {})
  }, [room.id, fetchRoomUnits])

  const isLoading = loadingUnitsRoomId === room.id
  const units = roomUnitsByRoomId[room.id] ?? []
  const loadError = unitsError

  const activeCount = units.filter((u) => u.status === 'ACTIVE').length
  const availableCount = units.filter(
    (u) => u.status === 'ACTIVE' && u.availability === 'available',
  ).length
  const softHeldCount = units.filter(
    (u) => u.status === 'ACTIVE' && u.availability === 'soft_held',
  ).length
  const occupiedCount = units.filter(
    (u) => u.status === 'ACTIVE' && u.availability === 'occupied',
  ).length

  const handleAddUnit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSaving || busyUnitId) return

    const cleanCode = newCode.trim()
    if (!cleanCode) {
      setActionError('Kode unit baru wajib diisi.')
      return
    }

    setActionError(null)
    setBusyUnitId('__create__')
    try {
      const created = await addRoomUnit(room.id, { code: cleanCode })
      setNewCode('')
      onNotify(`Unit "${created.code}" berhasil ditambahkan ke ${room.name}.`)
    } catch (error) {
      const msg = formatUnitErrorMessage(error, 'Gagal menambahkan unit baru.')
      setActionError(msg)
      onNotify(msg, 'error')
    } finally {
      setBusyUnitId(null)
    }
  }

  const handleSaveCode = async (unit: AdminRoomUnit) => {
    if (isSaving || busyUnitId) return
    const cleanCode = editingCode.trim()
    if (!cleanCode) {
      setActionError('Kode unit tidak boleh kosong.')
      return
    }
    if (cleanCode === unit.code) {
      setEditingUnitId(null)
      return
    }

    setActionError(null)
    setBusyUnitId(unit.id)
    try {
      const updated = await editRoomUnit(room.id, unit.id, { code: cleanCode })
      setEditingUnitId(null)
      onNotify(`Kode unit diperbarui menjadi "${updated.code}".`)
    } catch (error) {
      const msg = formatUnitErrorMessage(error, 'Gagal memperbarui kode unit.')
      setActionError(msg)
      onNotify(msg, 'error')
    } finally {
      setBusyUnitId(null)
    }
  }

  const handleToggleStatus = async (unit: AdminRoomUnit) => {
    if (isSaving || busyUnitId) return
    const nextStatus: RoomUnitStatus =
      unit.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'

    setActionError(null)
    setBusyUnitId(unit.id)
    try {
      const updated = await editRoomUnit(room.id, unit.id, {
        status: nextStatus,
      })
      onNotify(
        `Unit ${updated.code} ${nextStatus === 'ACTIVE' ? 'diaktifkan' : 'dinonaktifkan'}.`,
      )
    } catch (error) {
      const msg = formatUnitErrorMessage(
        error,
        'Gagal mengubah status unit kamar.',
      )
      setActionError(msg)
      onNotify(msg, 'error')
    } finally {
      setBusyUnitId(null)
    }
  }

  const handleConfirmDelete = async (unit: AdminRoomUnit) => {
    if (isSaving || busyUnitId) return

    setActionError(null)
    setBusyUnitId(unit.id)
    try {
      await removeRoomUnit(room.id, unit.id)
      setConfirmDeleteUnitId(null)
      onNotify(`Unit ${unit.code} berhasil dihapus.`)
    } catch (error) {
      const msg = formatUnitErrorMessage(error, 'Gagal menghapus unit kamar.')
      setActionError(msg)
      setConfirmDeleteUnitId(null)
      onNotify(msg, 'error')
    } finally {
      setBusyUnitId(null)
    }
  }

  return (
    <div className="p-6 overflow-y-auto space-y-5">
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-100">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
            MANAJEMEN UNIT KAMAR
          </p>
          <h3
            id="room-units-modal-title"
            className="font-display text-xl font-extrabold text-rindang-900 mt-0.5"
          >
            Kelola Unit · {room.name}
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Tambah nomor kamar, ubah kode, nonaktifkan unit sementara, atau hapus
            unit yang belum memiliki riwayat booking.
          </p>
        </div>
        <button
          type="button"
          disabled={Boolean(busyUnitId)}
          onClick={onClose}
          className="p-1.5 rounded-lg text-gray-400 hover:text-rindang-900 hover:bg-gray-100 cursor-pointer disabled:opacity-40"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="rounded-2xl bg-rindang-50 border border-rindang-900/10 p-3">
          <p className="text-[11px] text-ink-muted">Total Unit</p>
          <p className="font-display text-lg font-extrabold text-rindang-900">
            {units.length}
          </p>
          <p className="text-[10px] text-ink-muted">{activeCount} aktif</p>
        </div>
        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3">
          <p className="text-[11px] text-emerald-800">Tersedia</p>
          <p className="font-display text-lg font-extrabold text-emerald-900">
            {availableCount}
          </p>
        </div>
        <div className="rounded-2xl bg-coklat-soft border border-coklat-muda/30 p-3">
          <p className="text-[11px] text-coklat-tua">Dalam Pemesanan</p>
          <p className="font-display text-lg font-extrabold text-rindang-900">
            {softHeldCount}
          </p>
        </div>
        <div className="rounded-2xl bg-gray-50 border border-gray-200 p-3">
          <p className="text-[11px] text-gray-600">Terisi</p>
          <p className="font-display text-lg font-extrabold text-gray-900">
            {occupiedCount}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAddUnit}
        className="flex flex-col sm:flex-row gap-2.5 bg-rindang-50/70 border border-rindang-900/10 rounded-2xl p-3.5"
      >
        <input
          type="text"
          value={newCode}
          onChange={(event) => setNewCode(event.target.value)}
          placeholder="Kode unit baru (mis. D027 atau VIP-01)"
          disabled={Boolean(busyUnitId)}
          className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-coklat-muda"
        />
        <ShinyButton
          type="submit"
          size="sm"
          disabled={Boolean(busyUnitId) || isSaving}
        >
          {busyUnitId === '__create__' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Plus className="w-3.5 h-3.5" />
          )}
          <span>Tambah Unit</span>
        </ShinyButton>
      </form>

      {actionError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs font-medium text-rose-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
          Daftar Unit Kamar
        </p>
        <button
          type="button"
          disabled={isLoading || Boolean(busyUnitId)}
          onClick={() => void fetchRoomUnits(room.id).catch(() => {})}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-rindang-900 hover:text-coklat-tua cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {isLoading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
          <Loader2 className="w-5 h-5 animate-spin text-coklat-tua" />
          <span>Memuat daftar unit kamar...</span>
        </div>
      ) : loadError ? (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-2">
          <p className="text-xs font-semibold text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={() => void fetchRoomUnits(room.id).catch(() => {})}
            className="px-3.5 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : units.length === 0 ? (
        <div className="py-10 px-4 rounded-2xl bg-rindang-50/70 border border-rindang-900/10 text-center space-y-1.5">
          <DoorOpen className="w-8 h-8 text-coklat-tua mx-auto" />
          <p className="font-display text-sm font-bold text-rindang-900">
            Belum ada unit fisik terdaftar
          </p>
          <p className="text-xs text-ink-muted">
            Tambahkan kode unit pertama di atas agar kamar ini bisa dipilih dan
            dipesan tamu.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100 rounded-2xl border border-rindang-900/10 overflow-hidden max-h-80 overflow-y-auto">
          {units.map((unit) => {
            const statusMeta = ROOM_UNIT_STATUS_META[unit.status]
            const availMeta = UNIT_AVAILABILITY_META[unit.availability]
            const isEditing = editingUnitId === unit.id
            const isBusy = busyUnitId === unit.id
            const isConfirmingDelete = confirmDeleteUnitId === unit.id

            return (
              <div
                key={unit.id}
                className="px-4 py-3 bg-white hover:bg-rindang-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {isEditing ? (
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editingCode}
                        onChange={(event) => setEditingCode(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            void handleSaveCode(unit)
                          } else if (event.key === 'Escape') {
                            setEditingUnitId(null)
                          }
                        }}
                        disabled={isBusy}
                        className="w-28 px-2.5 py-1 rounded-lg border border-coklat-muda text-xs font-mono font-bold text-rindang-900 focus:outline-none"
                        aria-label={`Ubah kode unit ${unit.code}`}
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveCode(unit)}
                        className="p-1.5 rounded-lg bg-rindang-900 text-coklat-emas hover:bg-rindang-800 cursor-pointer disabled:opacity-50"
                        aria-label="Simpan kode"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setEditingUnitId(null)}
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 cursor-pointer"
                        aria-label="Batal ubah kode"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="font-mono text-sm font-extrabold text-rindang-900 min-w-14">
                      {unit.code}
                    </span>
                  )}

                  <span
                    className={`text-[11px] font-bold ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>

                  <span className="text-gray-300 text-xs">·</span>

                  <span
                    className={`text-[11px] font-bold ${availMeta.badgeClass}`}
                  >
                    {availMeta.label}
                  </span>

                  {unit.current_booking_code && (
                    <span className="px-2 py-0.5 rounded-md bg-rindang-50 border border-rindang-900/15 font-mono text-[10px] font-semibold text-rindang-900">
                      {unit.current_booking_code}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                  {!isEditing && (
                    <button
                      type="button"
                      disabled={Boolean(busyUnitId)}
                      onClick={() => {
                        setEditingUnitId(unit.id)
                        setEditingCode(unit.code)
                        setConfirmDeleteUnitId(null)
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rindang-900/15 text-[11px] font-semibold text-rindang-900 hover:bg-rindang-50 cursor-pointer disabled:opacity-50"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Kode</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={Boolean(busyUnitId)}
                    onClick={() => void handleToggleStatus(unit)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      unit.status === 'ACTIVE'
                        ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    {unit.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>

                  {isConfirmingDelete ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleConfirmDelete(unit)}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteUnitId(null)}
                        className="px-2 py-1 rounded-lg border border-gray-200 text-[11px] font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(busyUnitId)}
                      onClick={() => {
                        setConfirmDeleteUnitId(unit.id)
                        setEditingUnitId(null)
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                      aria-label={`Hapus unit ${unit.code}`}
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function RoomUnitsModal({
  room,
  onNotify,
  onClose,
}: RoomUnitsModalProps) {
  const isSaving = useAdminMasterStore((state) => state.isSaving)

  return (
    <Modal
      isOpen={Boolean(room)}
      onClose={isSaving ? () => {} : onClose}
      labelledBy="room-units-modal-title"
      maxWidthClass="max-w-3xl"
    >
      {room && (
        <RoomUnitsModalContent
          key={room.id}
          room={room}
          onNotify={onNotify}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}
