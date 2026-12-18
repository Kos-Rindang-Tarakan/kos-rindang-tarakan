import { RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx'
import { BookingActionModal } from '../../components/admin/BookingActionModal.tsx'
import {
  BookingTable,
  type BookingActionType,
} from '../../components/admin/BookingTable.tsx'
import { useAdminBookingStore } from '../../stores/admin/useAdminBookingStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'
import type { AdminBookingItem } from '../../types/admin.ts'
import { ApiRequestError } from '../../types/api.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'

export function AdminBookingsPage() {
  const {
    items,
    pagination,
    statusFilter,
    isLoading,
    isProcessingId,
    errorMessage,
    fetchBookings,
    setStatusFilter,
    setPage,
    approve,
    reject,
    complete,
  } = useAdminBookingStore()
  const showToast = useToastStore((state) => state.showToast)

  const [selectedBooking, setSelectedBooking] =
    useState<AdminBookingItem | null>(null)
  const [selectedAction, setSelectedAction] =
    useState<BookingActionType | null>(null)
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(
    null,
  )

  useEffect(() => {
    void fetchBookings({ page: 1, limit: 20 })
  }, [fetchBookings])

  const closeModal = () => {
    setSelectedBooking(null)
    setSelectedAction(null)
    setActionErrorMessage(null)
  }

  const handleActionFailure = (error: unknown, fallbackMessage: string) => {
    const message = formatUserFriendlyApiError(error, { fallbackMessage })

    if (error instanceof ApiRequestError && error.status === 409) {
      closeModal()
      void fetchBookings({ force: true })
    } else {
      setActionErrorMessage(message)
    }

    showToast(message, 'error')
  }

  const handleApprove = async (bookingId: string, adminNote: string) => {
    setActionErrorMessage(null)
    try {
      const result = await approve(bookingId, adminNote)
      showToast(
        `Booking ${result.booking_code} disetujui. Sisa stok tipe kamar: ${result.remaining_stock} unit.`,
      )
      closeModal()
    } catch (error) {
      handleActionFailure(error, 'Gagal menyetujui booking.')
    }
  }

  const handleReject = async (bookingId: string, reason: string) => {
    setActionErrorMessage(null)
    try {
      await reject(bookingId, reason)
      showToast('Booking ditolak dan unit kamar berhasil dilepaskan kembali.')
      closeModal()
    } catch (error) {
      handleActionFailure(error, 'Gagal menolak booking.')
    }
  }

  const handleComplete = async (bookingId: string) => {
    setActionErrorMessage(null)
    try {
      await complete(bookingId)
      showToast(
        'Masa sewa ditandai selesai. Penghuni kini dapat mengisi ulasan pasca-sewa.',
      )
      closeModal()
    } catch (error) {
      handleActionFailure(error, 'Gagal menandai masa sewa selesai.')
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="OPERASIONAL KOS"
        title="Manajemen Pengajuan Booking"
        description="Validasi pengajuan booking masuk, potong stok kamar secara otomatis saat disetujui, lepaskan unit bila ditolak, dan tandai masa sewa selesai."
        actions={
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void fetchBookings({ force: true })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rindang-900/15 bg-white text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        }
      />

      <BookingTable
        items={items}
        pagination={pagination}
        statusFilter={statusFilter}
        isLoading={isLoading}
        errorMessage={errorMessage}
        processingId={isProcessingId}
        onStatusFilterChange={(status) => void setStatusFilter(status)}
        onPageChange={(page) => void setPage(page)}
        onRetry={() => void fetchBookings({ force: true })}
        onSelectAction={(booking, action) => {
          setSelectedBooking(booking)
          setSelectedAction(action)
          setActionErrorMessage(null)
        }}
      />

      <BookingActionModal
        booking={selectedBooking}
        action={selectedAction}
        isSubmitting={Boolean(isProcessingId)}
        errorMessage={actionErrorMessage}
        onConfirmApprove={handleApprove}
        onConfirmReject={handleReject}
        onConfirmComplete={handleComplete}
        onClose={closeModal}
      />
    </div>
  )
}
