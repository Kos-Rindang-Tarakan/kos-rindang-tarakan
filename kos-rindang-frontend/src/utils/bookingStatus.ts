import type { BookingStatus } from '../types/booking.ts'

export interface BookingStatusMeta {
  label: string
  description: string
  badgeClass: string
  stepIndex: number
}

export const BOOKING_STATUS_META: Record<BookingStatus, BookingStatusMeta> = {
  PENDING_SOFT_HOLD: {
    label: 'Menunggu Konfirmasi',
    description:
      'Unit Anda sedang ditahan sementara. Silakan selesaikan konfirmasi pembayaran dengan Admin Kos Rindang.',
    badgeClass: 'text-amber-700',
    stepIndex: 1,
  },
  APPROVED: {
    label: 'Disetujui (Aktif)',
    description:
      'Pembayaran telah diverifikasi oleh Admin dan kamar telah resmi dialokasikan untuk Anda.',
    badgeClass: 'text-emerald-700',
    stepIndex: 2,
  },
  COMPLETED: {
    label: 'Masa Sewa Selesai',
    description:
      'Masa sewa Anda telah dinyatakan selesai. Terima kasih telah menetap di Kos Rindang Tarakan.',
    badgeClass: 'text-rindang-900',
    stepIndex: 3,
  },
  REJECTED: {
    label: 'Ditolak / Dilepas',
    description:
      'Pengajuan booking tidak dilanjutkan dan slot unit yang ditahan sementara telah dilepaskan kembali ke katalog.',
    badgeClass: 'text-rose-600',
    stepIndex: 0,
  },
}
