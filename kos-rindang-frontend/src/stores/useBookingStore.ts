import { create } from 'zustand'
import { createBooking } from '../services/bookingService.ts'
import { getRoomUnits } from '../services/roomService.ts'
import { ApiRequestError } from '../types/api.ts'
import type {
  CreateBookingPayload,
  CreateBookingResult,
} from '../types/booking.ts'
import type { DailyAddonSelection, PublicRoomUnit } from '../types/room.ts'
import { formatUserFriendlyApiError } from '../utils/apiErrorMessages.ts'
import { useRoomStore } from './useRoomStore.ts'

export interface BookingModalDefaults {
  roomId?: string
  unitId?: string
  durationMonths?: number
  addonIds?: string[]
  dailyAddons?: DailyAddonSelection[]
}

export function formatBookingErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError && error.code === 'VALIDATION_ERROR') {
    const issue = error.details[0]
    if (issue?.field === 'customer_phone') {
      return 'Nomor WhatsApp harus terdiri dari 8–20 digit angka yang valid.'
    }
    if (issue?.field === 'check_in_date') {
      return 'Tanggal masuk tidak boleh kurang dari hari ini (WITA).'
    }
    if (issue?.field === 'customer_name') {
      return 'Nama lengkap wajib diisi.'
    }
    if (issue?.field === 'occupation') {
      return 'Pekerjaan wajib diisi.'
    }
    if (issue?.field === 'duration_months') {
      return 'Durasi sewa harus bilangan bulat antara 1 hingga 24 bulan.'
    }
    if (issue?.field === 'unit_id') {
      return 'Unit kamar yang dipilih tidak valid atau sudah tidak tersedia. Silakan pilih unit lain.'
    }
    return issue?.issue || 'Periksa kembali data pemesanan yang Anda masukkan.'
  }

  return formatUserFriendlyApiError(error, {
    fallbackMessage: 'Gagal mengajukan pemesanan. Silakan coba lagi.',
    codeMessages: {
      ADDON_NOT_FOUND:
        'Salah satu fasilitas tambahan yang dipilih tidak lagi tersedia.',
    },
  })
}

interface BookingModalState {
  detailRoomId: string | null
  isBookingOpen: boolean
  bookingSessionKey: number
  bookingDefaults: BookingModalDefaults
  roomUnitsByRoomId: Record<string, PublicRoomUnit[]>
  loadingUnitsRoomId: string | null
  unitsError: string | null
  isSubmitting: boolean
  submitError: string | null
  createdBooking: CreateBookingResult | null
  openDetail: (roomId: string) => void
  closeDetail: () => void
  openBooking: (defaults?: BookingModalDefaults) => void
  closeBooking: () => void
  fetchBookingRoomUnits: (roomId: string) => Promise<void>
  clearSubmitError: () => void
  submitBooking: (payload: CreateBookingPayload) => Promise<CreateBookingResult>
}

let activeUnitsRequestId = 0

export const useBookingStore = create<BookingModalState>((set, get) => ({
  detailRoomId: null,
  isBookingOpen: false,
  bookingSessionKey: 0,
  bookingDefaults: {},
  roomUnitsByRoomId: {},
  loadingUnitsRoomId: null,
  unitsError: null,
  isSubmitting: false,
  submitError: null,
  createdBooking: null,

  openDetail: (roomId) => set({ detailRoomId: roomId }),

  closeDetail: () => set({ detailRoomId: null }),

  openBooking: (defaults = {}) =>
    set((state) => ({
      detailRoomId: null,
      isBookingOpen: true,
      bookingSessionKey: state.bookingSessionKey + 1,
      bookingDefaults: defaults,
      unitsError: null,
      submitError: null,
      createdBooking: null,
    })),

  closeBooking: () => set({ isBookingOpen: false }),

  fetchBookingRoomUnits: async (roomId) => {
    if (!roomId) return
    const requestId = ++activeUnitsRequestId
    set({ loadingUnitsRoomId: roomId, unitsError: null })

    try {
      const res = await getRoomUnits(roomId)
      if (activeUnitsRequestId !== requestId) return
      set((state) => ({
        roomUnitsByRoomId: {
          ...state.roomUnitsByRoomId,
          [roomId]: res.units,
        },
        loadingUnitsRoomId: null,
        unitsError: null,
      }))
    } catch (error) {
      if (activeUnitsRequestId !== requestId) return
      set({
        loadingUnitsRoomId: null,
        unitsError:
          error instanceof Error
            ? error.message
            : 'Gagal memuat daftar nomor unit kamar.',
      })
    }
  },

  clearSubmitError: () => set({ submitError: null }),

  submitBooking: async (payload) => {
    set({ isSubmitting: true, submitError: null })
    try {
      const result = await createBooking(payload)
      set({ createdBooking: result, isSubmitting: false })
      await useRoomStore.getState().fetchRooms(true)
      return result
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.code === 'ROOM_OUT_OF_STOCK' ||
          error.details.some((item) => item.field === 'unit_id'))
      ) {
        void get().fetchBookingRoomUnits(payload.room_id)
        void useRoomStore.getState().fetchRooms(true)
      }
      const message = formatBookingErrorMessage(error)
      set({ submitError: message, isSubmitting: false })
      throw new ApiRequestError(
        message,
        error instanceof ApiRequestError ? error.status : 500,
        error instanceof ApiRequestError ? error.code : undefined,
        error instanceof ApiRequestError ? error.details : [],
      )
    }
  },
}))
