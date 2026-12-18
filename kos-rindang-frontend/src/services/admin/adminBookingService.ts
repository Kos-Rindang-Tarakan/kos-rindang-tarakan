import { axiosClient } from '../../api/axiosClient.ts'
import type {
  AdminBookingListData,
  AdminBookingQueryParams,
  ApproveBookingPayload,
  ApproveBookingResult,
  CompleteBookingResult,
  RejectBookingPayload,
  RejectBookingResult,
} from '../../types/admin.ts'
import { ApiRequestError, type ApiResponse } from '../../types/api.ts'
import {
  USE_MOCK,
  readMockAdminBookings,
  readMockRooms,
  simulateLatency,
  writeMockAdminBookings,
  writeMockRooms,
} from '../mockHelper.ts'

export async function getAdminBookings(
  params: AdminBookingQueryParams = {},
): Promise<AdminBookingListData> {
  const page = Math.max(1, params.page ?? 1)
  const limit = Math.max(1, Math.min(100, params.limit ?? 20))

  if (USE_MOCK) {
    await simulateLatency(220)
    const allBookings = readMockAdminBookings()
    const filtered = params.status
      ? allBookings.filter((item) => item.status === params.status)
      : allBookings

    const totalItems = filtered.length
    const totalPages = Math.max(1, Math.ceil(totalItems / limit))
    const safePage = Math.min(page, totalPages)
    const startIndex = (safePage - 1) * limit

    return {
      items: filtered.slice(startIndex, startIndex + limit),
      pagination: {
        page: safePage,
        limit,
        total_items: totalItems,
        total_pages: totalPages,
      },
    }
  }

  const queryParams: Record<string, string | number> = { page, limit }
  if (params.status) queryParams.status = params.status

  const response = await axiosClient.get<ApiResponse<AdminBookingListData>>(
    '/admin/bookings',
    { params: queryParams },
  )
  return response.data.data
}

export async function approveBooking(
  bookingId: string,
  payload: ApproveBookingPayload = {},
): Promise<ApproveBookingResult> {
  if (USE_MOCK) {
    await simulateLatency(280)
    const bookings = readMockAdminBookings()
    const index = bookings.findIndex((item) => item.id === bookingId)
    if (index === -1) {
      throw new ApiRequestError(
        'Pengajuan booking tidak ditemukan',
        404,
        'BOOKING_NOT_FOUND',
      )
    }

    const booking = bookings[index]
    if (booking.status !== 'PENDING_SOFT_HOLD') {
      throw new ApiRequestError(
        'Booking ini sudah pernah diproses sebelumnya.',
        409,
        'BOOKING_ALREADY_PROCESSED',
      )
    }

    const rooms = readMockRooms()
    const roomIndex = rooms.findIndex((room) => room.id === booking.room_id)
    let remainingStock = 0

    if (roomIndex !== -1) {
      const room = rooms[roomIndex]
      const nextSoftHeld = Math.max(0, room.soft_held_units - 1)
      const nextAvailable =
        room.soft_held_units > 0
          ? room.available_stock
          : Math.max(0, room.available_stock - 1)

      rooms[roomIndex] = {
        ...room,
        available_stock: nextAvailable,
        soft_held_units: nextSoftHeld,
      }
      remainingStock = nextAvailable
      writeMockRooms(rooms)
    }

    bookings[index] = { ...booking, status: 'APPROVED' }
    writeMockAdminBookings(bookings)

    return {
      booking_id: booking.id,
      booking_code: booking.booking_code,
      status: 'APPROVED',
      room_id: booking.room_id,
      remaining_stock: remainingStock,
    }
  }

  const response = await axiosClient.patch<ApiResponse<ApproveBookingResult>>(
    `/admin/bookings/${encodeURIComponent(bookingId)}/approve`,
    payload,
  )
  return response.data.data
}

export async function rejectBooking(
  bookingId: string,
  payload: RejectBookingPayload,
): Promise<RejectBookingResult> {
  const cleanReason = payload.reason.trim()

  if (USE_MOCK) {
    await simulateLatency(260)
    if (!cleanReason) {
      throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', [
        { field: 'reason', issue: 'Alasan penolakan wajib diisi' },
      ])
    }

    const bookings = readMockAdminBookings()
    const index = bookings.findIndex((item) => item.id === bookingId)
    if (index === -1) {
      throw new ApiRequestError(
        'Pengajuan booking tidak ditemukan',
        404,
        'BOOKING_NOT_FOUND',
      )
    }

    const booking = bookings[index]
    if (booking.status !== 'PENDING_SOFT_HOLD') {
      throw new ApiRequestError(
        'Booking ini sudah pernah diproses sebelumnya.',
        409,
        'BOOKING_ALREADY_PROCESSED',
      )
    }

    const rooms = readMockRooms()
    const roomIndex = rooms.findIndex((room) => room.id === booking.room_id)
    if (roomIndex !== -1) {
      const room = rooms[roomIndex]
      const released = room.soft_held_units > 0 ? 1 : 0
      rooms[roomIndex] = {
        ...room,
        soft_held_units: Math.max(0, room.soft_held_units - 1),
        available_stock: Math.min(
          room.total_units,
          room.available_stock + released,
        ),
      }
      writeMockRooms(rooms)
    }

    bookings[index] = { ...booking, status: 'REJECTED' }
    writeMockAdminBookings(bookings)

    return {
      booking_id: booking.id,
      status: 'REJECTED',
    }
  }

  const response = await axiosClient.patch<ApiResponse<RejectBookingResult>>(
    `/admin/bookings/${encodeURIComponent(bookingId)}/reject`,
    { reason: cleanReason },
  )
  return response.data.data
}

export async function completeBooking(
  bookingId: string,
): Promise<CompleteBookingResult> {
  if (USE_MOCK) {
    await simulateLatency(260)
    const bookings = readMockAdminBookings()
    const index = bookings.findIndex((item) => item.id === bookingId)
    if (index === -1) {
      throw new ApiRequestError(
        'Pengajuan booking tidak ditemukan',
        404,
        'BOOKING_NOT_FOUND',
      )
    }

    const booking = bookings[index]
    if (booking.status !== 'APPROVED') {
      throw new ApiRequestError(
        'Hanya booking berstatus Disetujui yang dapat ditandai selesai.',
        409,
        'INVALID_STATUS_TRANSITION',
      )
    }

    const rooms = readMockRooms()
    const roomIndex = rooms.findIndex((room) => room.id === booking.room_id)
    if (roomIndex !== -1) {
      const room = rooms[roomIndex]
      rooms[roomIndex] = {
        ...room,
        available_stock: Math.min(room.total_units, room.available_stock + 1),
      }
      writeMockRooms(rooms)
    }

    bookings[index] = { ...booking, status: 'COMPLETED' }
    writeMockAdminBookings(bookings)

    return {
      booking_id: booking.id,
      booking_code: booking.booking_code,
      status: 'COMPLETED',
    }
  }

  const response = await axiosClient.patch<ApiResponse<CompleteBookingResult>>(
    `/admin/bookings/${encodeURIComponent(bookingId)}/complete`,
  )
  return response.data.data
}
