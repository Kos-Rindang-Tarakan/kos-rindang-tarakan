import { axiosClient } from '../api/axiosClient.ts'
import { SITE_CONFIG } from '../config/siteConfig.ts'
import { ApiRequestError, type ApiResponse } from '../types/api.ts'
import type {
  BookingTrackingData,
  CreateBookingPayload,
  CreateBookingResult,
} from '../types/booking.ts'
import { formatRupiah, normalizePhoneNumber } from '../utils/formatters.ts'
import {
  USE_MOCK,
  readMockAddons,
  readMockAdminBookings,
  readMockReviewedCodes,
  readMockRoomUnits,
  readMockRooms,
  simulateLatency,
  writeMockAdminBookings,
  writeMockRoomUnits,
  writeMockRooms,
} from './mockHelper.ts'

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<CreateBookingResult> {
  const cleanUnitId = payload.unit_id?.trim()
  const normalizedPayload: CreateBookingPayload = {
    ...payload,
    ...(cleanUnitId ? { unit_id: cleanUnitId } : {}),
    customer_name: payload.customer_name.trim(),
    customer_phone: normalizePhoneNumber(payload.customer_phone),
    occupation: payload.occupation.trim(),
    addon_ids: payload.addon_ids ?? [],
    daily_addons: payload.daily_addons ?? [],
  }
  if (!cleanUnitId) {
    delete normalizedPayload.unit_id
  }

  if (USE_MOCK) {
    await simulateLatency(320)

    const issues = []
    if (!normalizedPayload.customer_name) {
      issues.push({ field: 'customer_name', issue: 'Nama lengkap wajib diisi' })
    }
    if (normalizedPayload.customer_phone.length < 10) {
      issues.push({ field: 'customer_phone', issue: 'Nomor WhatsApp tidak valid' })
    }
    if (!normalizedPayload.occupation) {
      issues.push({ field: 'occupation', issue: 'Pekerjaan wajib diisi' })
    }
    if (!normalizedPayload.check_in_date) {
      issues.push({ field: 'check_in_date', issue: 'Tanggal masuk wajib diisi' })
    }
    if (
      !Number.isInteger(normalizedPayload.duration_months) ||
      normalizedPayload.duration_months < 1
    ) {
      issues.push({ field: 'duration_months', issue: 'Durasi minimal 1 bulan' })
    }

    if (issues.length > 0) {
      throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', issues)
    }

    const rooms = readMockRooms()
    const roomIndex = rooms.findIndex((item) => item.id === normalizedPayload.room_id)
    if (roomIndex === -1) {
      throw new ApiRequestError('Tipe kamar tidak ditemukan', 404, 'ROOM_NOT_FOUND')
    }

    const room = rooms[roomIndex]
    if (room.available_stock <= 0) {
      throw new ApiRequestError(
        'Stok kamar untuk tipe ini sedang habis atau dalam status Soft-Hold.',
        409,
        'ROOM_OUT_OF_STOCK',
      )
    }

    const allAddons = readMockAddons()
    const selectedMonthlyAddons = allAddons.filter(
      (addon) =>
        addon.pricing_unit === 'MONTH' &&
        normalizedPayload.addon_ids.includes(addon.id),
    )
    const selectedDailyDetails = normalizedPayload.daily_addons
      .map((item) => {
        const addon = allAddons.find(
          (candidate) =>
            candidate.id === item.addon_id && candidate.pricing_unit === 'DAY',
        )
        if (!addon) return null
        const days = Math.max(1, item.estimated_days)
        const qty = Math.max(1, item.quantity)
        return {
          addon,
          days,
          qty,
          subtotal: addon.price * days * qty,
        }
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))

    const addonsMonthly = selectedMonthlyAddons.reduce(
      (sum, addon) => sum + addon.price,
      0,
    )
    const dailyAddonsTotal = selectedDailyDetails.reduce(
      (sum, entry) => sum + entry.subtotal,
      0,
    )
    const totalEstimatedCost =
      (room.monthly_price + addonsMonthly) * normalizedPayload.duration_months +
      dailyAddonsTotal

    const now = new Date()
    const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, '')
    const randomSuffix = String(Math.floor(100 + Math.random() * 900))
    const bookingCode = `KRT-${dateStamp}-${randomSuffix}`
    const bookingId = `bkg_${Date.now().toString().slice(-5)}`
    const expiresAt = new Date(now.getTime() + 6 * 3600000).toISOString()

    let selectedUnitCode: string | null = null
    if (normalizedPayload.unit_id) {
      const units = readMockRoomUnits(room.id)
      const targetIndex = units.findIndex(
        (u) => u.id === normalizedPayload.unit_id && u.status === 'ACTIVE',
      )
      if (targetIndex === -1) {
        throw new ApiRequestError(
          'Unit kamar tidak ditemukan',
          400,
          'VALIDATION_ERROR',
          [{ field: 'unit_id', issue: 'Unit kamar tidak ditemukan' }],
        )
      }
      if (units[targetIndex].availability !== 'available') {
        throw new ApiRequestError(
          'Maaf, unit kamar ini baru saja terisi.',
          409,
          'ROOM_OUT_OF_STOCK',
        )
      }
      selectedUnitCode = units[targetIndex].code
      units[targetIndex] = {
        ...units[targetIndex],
        availability: 'soft_held',
        current_booking_code: bookingCode,
      }
      writeMockRoomUnits(room.id, units)
    } else {
      rooms[roomIndex] = {
        ...room,
        available_stock: room.available_stock - 1,
        soft_held_units: room.soft_held_units + 1,
      }
      writeMockRooms(rooms)
    }

    const bookings = readMockAdminBookings()
    bookings.unshift({
      id: bookingId,
      booking_code: bookingCode,
      status: 'PENDING_SOFT_HOLD',
      customer_name: normalizedPayload.customer_name,
      customer_phone: normalizedPayload.customer_phone,
      occupation: normalizedPayload.occupation,
      room_id: room.id,
      room_name: room.name,
      check_in_date: normalizedPayload.check_in_date,
      duration_months: normalizedPayload.duration_months,
      total_estimated_cost: totalEstimatedCost,
      created_at: now.toISOString(),
    })
    writeMockAdminBookings(bookings)

    const addonLabels = [
      ...selectedMonthlyAddons.map((addon) => addon.name),
      ...selectedDailyDetails.map(
        (entry) =>
          `${entry.addon.name} (${entry.days} hari${entry.qty > 1 ? ` × ${entry.qty}` : ''})`,
      ),
    ]
    const addonText =
      addonLabels.length > 0 ? ` + Add-ons (${addonLabels.join(', ')})` : ''
    const waText = `Halo Admin Kos Rindang Tarakan, saya ${normalizedPayload.customer_name} (${normalizedPayload.occupation}) mengajukan Booking Soft-Hold kode ${bookingCode} untuk ${room.name}${addonText}, check-in ${normalizedPayload.check_in_date} selama ${normalizedPayload.duration_months} bulan. Estimasi total: ${formatRupiah(totalEstimatedCost)}.`

    return {
      booking_id: bookingId,
      booking_code: bookingCode,
      status: 'PENDING_SOFT_HOLD',
      room_name: room.name,
      unit_code: selectedUnitCode,
      duration_months: normalizedPayload.duration_months,
      total_estimated_cost: totalEstimatedCost,
      soft_hold_expires_at: expiresAt,
      whatsapp_confirm_url: `https://wa.me/${SITE_CONFIG.adminWaNumber}?text=${encodeURIComponent(waText)}`,
    }
  }

  const response = await axiosClient.post<ApiResponse<CreateBookingResult>>(
    '/bookings',
    normalizedPayload,
  )
  return response.data.data
}

const pendingTrackRequests = new Map<string, Promise<BookingTrackingData>>()

export async function trackBooking(
  bookingCode: string,
): Promise<BookingTrackingData> {
  const cleanCode = bookingCode.trim().toUpperCase()
  const pending = pendingTrackRequests.get(cleanCode)
  if (pending) return pending

  const request = (async () => {
    if (USE_MOCK) {
      await simulateLatency(220)
      const found = readMockAdminBookings().find(
        (item) => item.booking_code.toUpperCase() === cleanCode,
      )

      if (!found) {
        throw new ApiRequestError(
          `Kode booking "${cleanCode}" tidak ditemukan. Periksa kembali kode Anda.`,
          404,
          'BOOKING_NOT_FOUND',
        )
      }

      const reviewedCodes = readMockReviewedCodes()
      return {
        booking_code: found.booking_code,
        status: found.status,
        room_name: found.room_name,
        customer_name: found.customer_name,
        check_in_date: found.check_in_date,
        duration_months: found.duration_months,
        total_estimated_cost: found.total_estimated_cost,
        can_submit_review:
          found.status === 'COMPLETED' &&
          !reviewedCodes.includes(found.booking_code),
      }
    }

    const response = await axiosClient.get<ApiResponse<BookingTrackingData>>(
      `/bookings/${encodeURIComponent(cleanCode)}`,
    )
    return response.data.data
  })().finally(() => {
    if (pendingTrackRequests.get(cleanCode) === request) {
      pendingTrackRequests.delete(cleanCode)
    }
  })

  pendingTrackRequests.set(cleanCode, request)
  return request
}
