import type { WhatsAppSessionStatus } from '../types/admin.ts'

export interface WhatsappStatusMeta {
  label: string
  badgeClass: string
  description: string
  tone: 'success' | 'warning' | 'danger' | 'neutral'
}

export function getWhatsappStatusMeta(
  status?: WhatsAppSessionStatus,
): WhatsappStatusMeta {
  switch (status) {
    case 'WORKING':
      return {
        label: 'Terhubung',
        badgeClass: 'text-emerald-700',
        description:
          'WhatsApp Admin sudah terhubung. Admin bisa langsung mengirim pesan ke nomor bot untuk menanyakan kamar kosong, pemesanan, atau laporan kos.',
        tone: 'success',
      }
    case 'SCAN_QR_CODE':
      return {
        label: 'Menunggu Pemindaian QR',
        badgeClass: 'text-amber-700',
        description:
          'Pindai kode QR yang muncul di panel kanan menggunakan WhatsApp di ponsel Admin untuk menghubungkan perangkat.',
        tone: 'warning',
      }
    case 'STARTING':
      return {
        label: 'Menyiapkan Koneksi',
        badgeClass: 'text-amber-700',
        description:
          'Sedang menyiapkan koneksi WhatsApp. Kode QR akan tampil otomatis dalam beberapa detik.',
        tone: 'warning',
      }
    case 'STOPPED':
      return {
        label: 'Tidak Aktif',
        badgeClass: 'text-slate-600',
        description:
          'Koneksi WhatsApp sedang tidak aktif. Tekan "Siapkan Koneksi & QR" untuk menyalakan kembali dan menampilkan kode QR.',
        tone: 'neutral',
      }
    case 'FAILED':
      return {
        label: 'Koneksi Terputus',
        badgeClass: 'text-rose-600',
        description:
          'Koneksi WhatsApp terputus atau batas waktu pindai habis. Tekan "Siapkan Koneksi & QR" untuk memuat kode QR baru.',
        tone: 'danger',
      }
    case 'NOT_CREATED':
      return {
        label: 'Belum Terhubung',
        badgeClass: 'text-slate-600',
        description:
          'WhatsApp Admin belum ditautkan. Tekan "Siapkan Koneksi & QR" untuk memulai penautan perangkat.',
        tone: 'neutral',
      }
    default:
      return {
        label: 'Memeriksa Status...',
        badgeClass: 'text-rindang-900',
        description: 'Sedang memeriksa status koneksi WhatsApp Admin.',
        tone: 'neutral',
      }
  }
}
