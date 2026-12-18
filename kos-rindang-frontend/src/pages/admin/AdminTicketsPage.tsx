import { RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx'
import { ConfirmDialogModal } from '../../components/admin/ConfirmDialogModal.tsx'
import { TicketListTable } from '../../components/admin/TicketListTable.tsx'
import { useAdminOperationsStore } from '../../stores/admin/useAdminOperationsStore.ts'
import { useToastStore } from '../../stores/useToastStore.ts'
import type { AdminTicket } from '../../types/admin.ts'
import { ApiRequestError } from '../../types/api.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'

export function AdminTicketsPage() {
  const {
    tickets,
    isLoadingTickets,
    ticketsError,
    resolvingTicketId,
    fetchTickets,
    resolveTicket,
  } = useAdminOperationsStore()
  const showToast = useToastStore((state) => state.showToast)

  const [selectedTicket, setSelectedTicket] = useState<AdminTicket | null>(null)

  useEffect(() => {
    void fetchTickets()
  }, [fetchTickets])

  const handleConfirmResolve = async () => {
    if (!selectedTicket) return
    try {
      await resolveTicket(selectedTicket.id)
      showToast(`Tiket #${selectedTicket.id} berhasil ditandai selesai.`)
      setSelectedTicket(null)
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.status === 409 ||
          error.status === 404 ||
          error.code === 'TICKET_ALREADY_RESOLVED' ||
          error.code === 'TICKET_NOT_FOUND')
      ) {
        void fetchTickets({ force: true })
      }
      const message = formatUserFriendlyApiError(error, {
        fallbackMessage: 'Gagal menandai tiket keluhan selesai.',
      })
      showToast(message, 'error')
      setSelectedTicket(null)
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="OPERASIONAL KOS"
        title="Tiket Keluhan Penghuni"
        description="Kelola laporan keluhan fasilitas penghuni yang diteruskan otomatis dari Asisten Chat Website Kos Rindang."
        actions={
          <button
            type="button"
            disabled={isLoadingTickets}
            onClick={() => void fetchTickets({ force: true })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rindang-900/15 bg-white text-xs font-bold text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoadingTickets ? 'animate-spin' : ''}`}
            />
            <span>Muat Ulang</span>
          </button>
        }
      />

      <TicketListTable
        tickets={tickets}
        isLoading={isLoadingTickets}
        errorMessage={ticketsError}
        resolvingId={resolvingTicketId}
        onSelectResolve={setSelectedTicket}
        onRetry={() => void fetchTickets({ force: true })}
      />

      <ConfirmDialogModal
        isOpen={Boolean(selectedTicket)}
        title={`Tandai Tiket #${selectedTicket?.id ?? ''} Selesai?`}
        description="Pastikan kendala fasilitas telah ditangani sebelum menandai tiket keluhan ini sebagai selesai."
        confirmLabel="Tandai Selesai"
        isSubmitting={Boolean(resolvingTicketId)}
        onConfirm={() => void handleConfirmResolve()}
        onClose={() => setSelectedTicket(null)}
      />
    </div>
  )
}
