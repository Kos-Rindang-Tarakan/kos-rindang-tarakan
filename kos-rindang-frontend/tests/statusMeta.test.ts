import { describe, expect, test } from 'bun:test'
import type {
  RoomUnitStatus,
  TicketPriority,
  TicketStatus,
  WhatsAppSessionStatus,
} from '../src/types/admin.ts'
import { ApiRequestError } from '../src/types/api.ts'
import type { BookingStatus } from '../src/types/booking.ts'
import type { UnitAvailability } from '../src/types/room.ts'
import { formatUserFriendlyApiError } from '../src/utils/apiErrorMessages.ts'
import { BOOKING_STATUS_META } from '../src/utils/bookingStatus.ts'
import {
  ROOM_UNIT_STATUS_META,
  UNIT_AVAILABILITY_META,
} from '../src/utils/roomUnitStatus.ts'
import {
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  formatTicketCategoryLabel,
  getTicketPriorityMeta,
} from '../src/utils/ticketStatus.ts'
import { getWhatsappStatusMeta } from '../src/utils/whatsappStatus.ts'

function expectTextOnlyStatusClass(badgeClass: string): void {
  expect(badgeClass.trim().length).toBeGreaterThan(0)
  expect(badgeClass).toContain('text-')
  expect(badgeClass).not.toContain('bg-')
  expect(badgeClass).not.toContain('border')
  expect(badgeClass).not.toContain('rounded-full')
}

describe('status metadata maps', () => {
  test('BOOKING_STATUS_META melengkapi seluruh BookingStatus dan urutan step', () => {
    const allStatuses: BookingStatus[] = [
      'PENDING_SOFT_HOLD',
      'APPROVED',
      'REJECTED',
      'COMPLETED',
    ]

    for (const status of allStatuses) {
      const meta = BOOKING_STATUS_META[status]
      expect(meta).toBeDefined()
      expect(meta.label.trim().length).toBeGreaterThan(0)
      expect(meta.description.trim().length).toBeGreaterThan(0)
      expectTextOnlyStatusClass(meta.badgeClass)
    }

    expect(BOOKING_STATUS_META.REJECTED.stepIndex).toBe(0)
    expect(BOOKING_STATUS_META.PENDING_SOFT_HOLD.stepIndex).toBe(1)
    expect(BOOKING_STATUS_META.APPROVED.stepIndex).toBe(2)
    expect(BOOKING_STATUS_META.COMPLETED.stepIndex).toBe(3)
  })

  test('TICKET_PRIORITY_META, helper tiket, dan TICKET_STATUS_META menangani nilai valid serta null dengan aman', () => {
    const priorities: TicketPriority[] = ['HIGH', 'MEDIUM']
    for (const priority of priorities) {
      const meta = TICKET_PRIORITY_META[priority]
      expect(meta.label.trim().length).toBeGreaterThan(0)
      expectTextOnlyStatusClass(meta.badgeClass)
      expect(getTicketPriorityMeta(priority)).toEqual(meta)
    }

    expect(getTicketPriorityMeta('high')?.label).toBe('Prioritas Tinggi')
    expect(getTicketPriorityMeta(null)).toBeNull()
    expect(getTicketPriorityMeta('   ')).toBeNull()
    expect(getTicketPriorityMeta('LOW')?.label).toBe('Prioritas Rendah')
    expect(getTicketPriorityMeta('URGENT_TASK')?.label).toBe('Urgent Task')
    expectTextOnlyStatusClass(getTicketPriorityMeta('LOW')?.badgeClass ?? '')

    expect(formatTicketCategoryLabel('keluhan_fasilitas')).toBe(
      'Keluhan Fasilitas',
    )
    expect(formatTicketCategoryLabel('gangguan_listrik')).toBe(
      'Gangguan Listrik',
    )
    expect(formatTicketCategoryLabel(null)).toBeNull()

    const ticketStatuses: TicketStatus[] = ['OPEN', 'RESOLVED']
    for (const status of ticketStatuses) {
      const meta = TICKET_STATUS_META[status]
      expect(meta.label.trim().length).toBeGreaterThan(0)
      expectTextOnlyStatusClass(meta.badgeClass)
    }
  })

  test('UNIT_AVAILABILITY_META dan ROOM_UNIT_STATUS_META melengkapi seluruh union unit kamar', () => {
    const availabilities: UnitAvailability[] = [
      'available',
      'soft_held',
      'occupied',
    ]
    for (const availability of availabilities) {
      const meta = UNIT_AVAILABILITY_META[availability]
      expect(meta.label.trim().length).toBeGreaterThan(0)
      expect(meta.shortLabel.trim().length).toBeGreaterThan(0)
      expectTextOnlyStatusClass(meta.badgeClass)
      expect(meta.dotClass.trim().length).toBeGreaterThan(0)
    }

    const statuses: RoomUnitStatus[] = ['ACTIVE', 'INACTIVE']
    for (const status of statuses) {
      const meta = ROOM_UNIT_STATUS_META[status]
      expect(meta.label.trim().length).toBeGreaterThan(0)
      expectTextOnlyStatusClass(meta.badgeClass)
    }
  })

  test('getWhatsappStatusMeta hanya memakai warna teks, tanpa enum mentah, dan bebas jargon teknis', () => {
    const waStatuses: Array<WhatsAppSessionStatus | undefined> = [
      'WORKING',
      'SCAN_QR_CODE',
      'STARTING',
      'STOPPED',
      'FAILED',
      'NOT_CREATED',
      undefined,
    ]
    const rawEnums = [
      'WORKING',
      'SCAN_QR_CODE',
      'STARTING',
      'STOPPED',
      'FAILED',
      'NOT_CREATED',
    ]

    for (const status of waStatuses) {
      const meta = getWhatsappStatusMeta(status)
      expect(meta.label.trim().length).toBeGreaterThan(0)
      expect(meta.description.trim().length).toBeGreaterThan(0)
      expectTextOnlyStatusClass(meta.badgeClass)

      for (const rawEnum of rawEnums) {
        expect(meta.label).not.toContain(rawEnum)
      }
      expect(meta.description.toUpperCase()).not.toContain('WAHA')
      expect(meta.description.toUpperCase()).not.toContain('WEBHOOK')
      expect(meta.description.toUpperCase()).not.toContain('KPI')
      expect(meta.description.toLowerCase()).not.toContain('backend')
    }
  })

  test('formatUserFriendlyApiError menerjemahkan kode backend & Network Error menjadi bahasa ramah pengguna', () => {
    expect(
      formatUserFriendlyApiError(
        new ApiRequestError('Booking already processed', 409, 'BOOKING_ALREADY_PROCESSED'),
        { fallbackMessage: 'Fallback' },
      ),
    ).toContain('sudah diproses')

    expect(
      formatUserFriendlyApiError(
        new ApiRequestError('WhatsApp gateway is unavailable', 503, 'SERVICE_UNAVAILABLE'),
        { fallbackMessage: 'Fallback' },
      ),
    ).not.toContain('WhatsApp gateway is unavailable')

    expect(
      formatUserFriendlyApiError(new Error('Network Error'), {
        fallbackMessage: 'Fallback',
      }),
    ).toContain('koneksi internet')
  })
})
