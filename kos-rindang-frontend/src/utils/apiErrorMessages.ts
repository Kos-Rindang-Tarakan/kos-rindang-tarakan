import { ApiRequestError } from '../types/api.ts'

export interface ApiErrorFormatOptions {
  fallbackMessage: string
  codeMessages?: Partial<Record<string, string>>
  statusMessages?: Partial<Record<number, string>>
}

const DEFAULT_CODE_MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  FORBIDDEN: 'Anda tidak memiliki izin akses untuk melakukan tindakan ini.',
  REVIEW_NOT_ELIGIBLE:
    'Ulasan hanya dapat dikirim setelah masa sewa selesai.',
  RESOURCE_NOT_FOUND: 'Data yang diminta tidak ditemukan.',
  ROOM_NOT_FOUND: 'Data tipe kamar tidak ditemukan.',
  ADDON_NOT_FOUND: 'Data fasilitas tambahan tidak ditemukan.',
  BOOKING_NOT_FOUND: 'Kode pemesanan tidak ditemukan.',
  UNIT_NOT_FOUND: 'Data unit kamar tidak ditemukan atau sudah dihapus.',
  TICKET_NOT_FOUND: 'Tiket keluhan tidak ditemukan atau sudah dihapus.',
  ROOM_OUT_OF_STOCK:
    'Unit kamar ini baru saja dipesan atau stok sudah habis. Silakan pilih unit atau tipe lain.',
  BOOKING_ALREADY_PROCESSED:
    'Pengajuan pemesanan ini sudah diproses sebelumnya.',
  INVALID_STATUS_TRANSITION:
    'Status pemesanan saat ini tidak dapat diubah ke tahap tersebut.',
  REVIEW_ALREADY_SUBMITTED:
    'Ulasan untuk pemesanan ini sudah pernah dikirimkan.',
  ROOM_NAME_ALREADY_EXISTS:
    'Nama tipe kamar sudah terdaftar. Gunakan nama lain.',
  ROOM_IN_USE:
    'Tipe kamar masih digunakan oleh pemesanan atau unit aktif sehingga belum dapat dihapus.',
  UNIT_IN_USE:
    'Unit kamar sedang terisi atau memiliki riwayat pemesanan sehingga tidak dapat diubah atau dihapus.',
  UNIT_CODE_ALREADY_EXISTS:
    'Kode unit sudah terdaftar pada tipe kamar ini.',
  ADDON_NAME_ALREADY_EXISTS: 'Nama fasilitas tambahan sudah terdaftar.',
  ADDON_IN_USE:
    'Fasilitas tambahan masih dipakai pada data pemesanan sehingga belum dapat dihapus.',
  TICKET_ALREADY_RESOLVED: 'Tiket keluhan ini sudah ditandai selesai sebelumnya.',
  RATE_LIMIT_EXCEEDED:
    'Permintaan terlalu sering dalam waktu singkat. Mohon tunggu sebentar lalu coba lagi.',
  DS_SERVICE_UNAVAILABLE:
    'Layanan pintar sedang tidak dapat dihubungi sementara. Silakan coba lagi nanti.',
  SERVICE_UNAVAILABLE:
    'Layanan sedang tidak tersedia atau sibuk. Silakan coba lagi beberapa saat.',
  STORAGE_UNAVAILABLE:
    'Layanan penyimpanan gambar sedang tidak tersedia. Silakan coba lagi beberapa saat.',
  INVALID_EMAIL_OR_PASSWORD:
    'Email atau password salah. Periksa kembali akun Anda.',
  INVALID_EMAIL: 'Format alamat email tidak valid.',
}

/**
 * Menerjemahkan error dari backend/API ke pesan Bahasa Indonesia yang jelas bagi pengguna non-IT.
 */
export function formatUserFriendlyApiError(
  error: unknown,
  options: ApiErrorFormatOptions,
): string {
  const { fallbackMessage, codeMessages, statusMessages } = options

  if (error instanceof ApiRequestError) {
    const code = error.code?.trim().toUpperCase()

    if (code && codeMessages?.[code]) {
      return codeMessages[code]
    }

    if (error.status in (statusMessages ?? {}) && statusMessages?.[error.status]) {
      return statusMessages[error.status] as string
    }

    if (code === 'VALIDATION_ERROR' || error.status === 400) {
      return error.details[0]?.issue || error.message || fallbackMessage
    }

    if (code && DEFAULT_CODE_MESSAGES[code]) {
      return DEFAULT_CODE_MESSAGES[code]
    }

    if (error.status === 401) {
      return 'Anda tidak memiliki izin akses atau sesi telah berakhir. Silakan masuk kembali.'
    }

    if (error.status === 403) {
      return 'Anda tidak memiliki izin akses untuk memuat data ini.'
    }

    if (error.status === 429) {
      return DEFAULT_CODE_MESSAGES.RATE_LIMIT_EXCEEDED
    }

    if (error.status === 502) {
      return DEFAULT_CODE_MESSAGES.DS_SERVICE_UNAVAILABLE
    }

    if (error.status === 503) {
      return DEFAULT_CODE_MESSAGES.SERVICE_UNAVAILABLE
    }

    if (error.status >= 500) {
      return fallbackMessage
    }

    return error.details[0]?.issue || error.message || fallbackMessage
  }

  if (error instanceof Error) {
    if (error.message === 'Network Error') {
      return 'Gagal terhubung ke layanan. Periksa koneksi internet Anda lalu coba lagi.'
    }
    return error.message || fallbackMessage
  }

  return fallbackMessage
}
