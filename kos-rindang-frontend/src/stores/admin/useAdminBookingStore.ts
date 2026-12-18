import { create } from 'zustand'
import {
  approveBooking,
  completeBooking,
  getAdminBookings,
  rejectBooking,
} from '../../services/admin/adminBookingService.ts'
import type {
  AdminBookingItem,
  ApproveBookingResult,
  PaginationMeta,
} from '../../types/admin.ts'
import type { BookingStatus } from '../../types/booking.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'
import { useRoomStore } from '../useRoomStore.ts'
import { useAdminOperationsStore } from './useAdminOperationsStore.ts'

interface FetchBookingsOptions {
  status?: BookingStatus | ''
  page?: number
  limit?: number
  force?: boolean
}

interface AdminBookingState {
  items: AdminBookingItem[]
  pagination: PaginationMeta
  statusFilter: BookingStatus | ''
  isLoading: boolean
  isProcessingId: string | null
  errorMessage: string | null
  fetchBookings: (options?: FetchBookingsOptions) => Promise<void>
  setStatusFilter: (status: BookingStatus | '') => Promise<void>
  setPage: (page: number) => Promise<void>
  approve: (
    bookingId: string,
    adminNote?: string,
  ) => Promise<ApproveBookingResult>
  reject: (bookingId: string, reason: string) => Promise<void>
  complete: (bookingId: string) => Promise<void>
}

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 20,
  total_items: 0,
  total_pages: 1,
}

const pendingBookingFetches = new Map<string, Promise<void>>()

export const useAdminBookingStore = create<AdminBookingState>((set, get) => ({
  items: [],
  pagination: DEFAULT_PAGINATION,
  statusFilter: '',
  isLoading: false,
  isProcessingId: null,
  errorMessage: null,

  fetchBookings: async (options = {}) => {
    const status = options.status ?? get().statusFilter
    const page = options.page ?? get().pagination.page
    const limit = options.limit ?? get().pagination.limit
    const key = `${status}:${page}:${limit}`

    if (!options.force) {
      const pending = pendingBookingFetches.get(key)
      if (pending) return pending
    }

    set({ isLoading: true, errorMessage: null })
    const request = (async () => {
      try {
        const data = await getAdminBookings({ status, page, limit })
        set({
          items: data.items,
          pagination: data.pagination,
          statusFilter: status,
          isLoading: false,
          errorMessage: null,
        })
      } catch (error) {
        set({
          isLoading: false,
          errorMessage: formatUserFriendlyApiError(error, {
            fallbackMessage: 'Gagal memuat daftar pengajuan pemesanan.',
          }),
        })
      }
    })().finally(() => {
      if (pendingBookingFetches.get(key) === request) {
        pendingBookingFetches.delete(key)
      }
    })

    pendingBookingFetches.set(key, request)
    return request
  },

  setStatusFilter: async (status) => {
    await get().fetchBookings({ status, page: 1, force: true })
  },

  setPage: async (page) => {
    await get().fetchBookings({ page, force: true })
  },

  approve: async (bookingId, adminNote) => {
    set({ isProcessingId: bookingId })
    try {
      const result = await approveBooking(bookingId, {
        admin_note: adminNote?.trim() || undefined,
      })
      await Promise.all([
        get().fetchBookings({ force: true }),
        useRoomStore.getState().fetchRooms(true),
        useAdminOperationsStore.getState().fetchKpi(),
      ])
      return result
    } finally {
      set({ isProcessingId: null })
    }
  },

  reject: async (bookingId, reason) => {
    set({ isProcessingId: bookingId })
    try {
      await rejectBooking(bookingId, { reason })
      await Promise.all([
        get().fetchBookings({ force: true }),
        useRoomStore.getState().fetchRooms(true),
        useAdminOperationsStore.getState().fetchKpi(),
      ])
    } finally {
      set({ isProcessingId: null })
    }
  },

  complete: async (bookingId) => {
    set({ isProcessingId: bookingId })
    try {
      await completeBooking(bookingId)
      await Promise.all([
        get().fetchBookings({ force: true }),
        useRoomStore.getState().fetchRooms(true),
        useAdminOperationsStore.getState().fetchKpi(),
      ])
    } finally {
      set({ isProcessingId: null })
    }
  },
}))
