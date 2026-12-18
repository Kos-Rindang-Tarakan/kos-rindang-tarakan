import {
  AlertCircle,
  CheckCircle2,
  Flag,
  Loader2,
  X,
  XCircle,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { AdminBookingItem } from '../../types/admin.ts'
import { formatDateId, formatRupiah } from '../../utils/formatters.ts'
import { Modal } from '../ui/Modal.tsx'
import { ShinyButton } from '../ui/ShinyButton.tsx'
import type { BookingActionType } from './BookingTable.tsx'

interface BookingActionModalProps {
  booking: AdminBookingItem | null
  action: BookingActionType | null
  isSubmitting: boolean
  errorMessage?: string | null
  onConfirmApprove: (bookingId: string, adminNote: string) => Promise<void>
  onConfirmReject: (bookingId: string, reason: string) => Promise<void>
  onConfirmComplete: (bookingId: string) => Promise<void>
  onClose: () => void
}

function BookingActionModalContent({
  booking,
  action,
  isSubmitting,
  errorMessage,
  onConfirmApprove,
  onConfirmReject,
  onConfirmComplete,
  onClose,
}: {
  booking: AdminBookingItem
  action: BookingActionType
  isSubmitting: boolean
  errorMessage?: string | null
  onConfirmApprove: (bookingId: string, adminNote: string) => Promise<void>
  onConfirmReject: (bookingId: string, reason: string) => Promise<void>
  onConfirmComplete: (bookingId: string) => Promise<void>
  onClose: () => void
}) {
  const [adminNote, setAdminNote] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return

    if (action === 'approve') {
      await onConfirmApprove(booking.id, adminNote)
      return
    }
    if (action === 'reject') {
      if (!rejectReason.trim()) {
        setLocalError('Alasan penolakan wajib diisi.')
        return
      }
      setLocalError(null)
      await onConfirmReject(booking.id, rejectReason)
      return
    }
    await onConfirmComplete(booking.id)
  }

  const config = {
    approve: {
      eyebrow: 'VALIDASI PEMESANAN',
      title: 'Setujui Pengajuan Booking',
      icon: CheckCircle2,
      iconClass: 'bg-rindang-100 text-rindang-900',
      description:
        'Menyetujui pengajuan ini akan mengubah status menjadi Disetujui dan mengurangi stok kamar tersedia secara otomatis (-1 unit).',
      submitLabel: 'Setujui Booking',
    },
    reject: {
      eyebrow: 'PENOLAKAN PEMESANAN',
      title: 'Tolak Pengajuan Booking',
      icon: XCircle,
      iconClass: 'bg-rose-50 text-rose-600',
      description:
        'Menolak pengajuan ini akan mengubah status menjadi Ditolak dan melepaskan unit yang ditahan sementara kembali ke katalog.',
      submitLabel: 'Tolak Pemesanan',
    },
    complete: {
      eyebrow: 'SELESAIKAN MASA SEWA',
      title: 'Tandai Masa Sewa Selesai',
      icon: Flag,
      iconClass: 'bg-coklat-soft text-coklat-tua',
      description:
        'Status pemesanan akan berubah menjadi Masa Sewa Selesai sehingga penghuni dapat mengirimkan ulasan melalui kode booking.',
      submitLabel: 'Tandai Masa Sewa Selesai',
    },
  }[action]

  const Icon = config.icon
  const visibleError = localError || errorMessage

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${config.iconClass}`}
          >
            <Icon className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coklat-tua">
              {config.eyebrow}
            </p>
            <h3
              id="booking-action-modal-title"
              className="font-display text-xl font-extrabold text-rindang-900 mt-0.5"
            >
              {config.title}
            </h3>
          </div>
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={onClose}
          className="p-1.5 rounded-lg text-gray-400 hover:text-rindang-900 hover:bg-gray-100 cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {visibleError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs font-medium text-rose-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{visibleError}</span>
        </div>
      )}

      <div className="p-4 rounded-2xl bg-rindang-50 border border-rindang-900/10 space-y-1.5 text-xs">
        <div className="flex justify-between gap-2">
          <span className="text-ink-muted">Kode Booking</span>
          <span className="font-display font-extrabold text-rindang-900">
            {booking.booking_code}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-ink-muted">Penghuni</span>
          <span className="font-semibold text-rindang-900">
            {booking.customer_name} ({booking.occupation})
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-ink-muted">Kamar &amp; Durasi</span>
          <span className="font-semibold text-rindang-900">
            {booking.room_name}
            {booking.unit_code ? ` (Unit ${booking.unit_code})` : ''} ·{' '}
            {booking.duration_months} bln ({formatDateId(booking.check_in_date)})
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-ink-muted">Estimasi Total</span>
          <span className="font-bold text-coklat-tua">
            {formatRupiah(booking.total_estimated_cost)}
          </span>
        </div>
      </div>

      <p className="text-xs text-ink-muted leading-relaxed">
        {config.description}
      </p>

      {action === 'approve' && (
        <div>
          <label
            htmlFor="approveAdminNote"
            className="block text-xs font-semibold text-gray-700 mb-1.5"
          >
            Catatan Admin (Opsional)
          </label>
          <input
            id="approveAdminNote"
            type="text"
            value={adminNote}
            onChange={(event) => setAdminNote(event.target.value)}
            placeholder="Contoh: Transfer DP terverifikasi via BCA"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda"
          />
        </div>
      )}

      {action === 'reject' && (
        <div>
          <label
            htmlFor="rejectReasonInput"
            className="block text-xs font-semibold text-gray-700 mb-1.5"
          >
            Alasan Penolakan (Wajib)
          </label>
          <textarea
            id="rejectReasonInput"
            rows={3}
            required
            value={rejectReason}
            onChange={(event) => {
              if (localError) setLocalError(null)
              setRejectReason(event.target.value)
            }}
            placeholder="Contoh: Tidak ada konfirmasi pembayaran hingga batas waktu berakhir"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-coklat-muda resize-none"
          />
        </div>
      )}

      <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
        >
          Batal
        </button>

        {action === 'reject' ? (
          <button
            type="submit"
            disabled={isSubmitting || !rejectReason.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{config.submitLabel}</span>
          </button>
        ) : (
          <ShinyButton type="submit" size="sm" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{config.submitLabel}</span>
          </ShinyButton>
        )}
      </div>
    </form>
  )
}

export function BookingActionModal({
  booking,
  action,
  isSubmitting,
  onConfirmApprove,
  onConfirmReject,
  onConfirmComplete,
  onClose,
}: BookingActionModalProps) {
  return (
    <Modal
      isOpen={Boolean(booking && action)}
      onClose={isSubmitting ? () => {} : onClose}
      labelledBy="booking-action-modal-title"
      maxWidthClass="max-w-md"
    >
      {booking && action && (
        <BookingActionModalContent
          key={`${booking.id}_${action}`}
          booking={booking}
          action={action}
          isSubmitting={isSubmitting}
          onConfirmApprove={onConfirmApprove}
          onConfirmReject={onConfirmReject}
          onConfirmComplete={onConfirmComplete}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}
