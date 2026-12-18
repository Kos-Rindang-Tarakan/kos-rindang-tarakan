import mockAddonsData from '../mocks/addons.json'
import mockAdminBookingsData from '../mocks/admin/bookings.json'
import mockAdminReviewsData from '../mocks/admin/reviews.json'
import mockAdminTicketsData from '../mocks/admin/tickets.json'
import mockRoomsData from '../mocks/rooms.json'
import type {
  AdminBookingItem,
  AdminReviewItem,
  AdminRoomUnit,
  AdminTicket,
  ReviewSentiment,
  WhatsAppSessionData,
} from '../types/admin.ts'
import type { AuthUser } from '../types/auth.ts'
import type { Addon, RoomDetail } from '../types/room.ts'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const STORAGE_KEYS = {
  rooms: 'kr_mock_rooms_v2',
  roomUnits: 'kr_mock_room_units_v2',
  addons: 'kr_mock_addons_v2',
  bookings: 'kr_mock_admin_bookings_v2',
  tickets: 'kr_mock_admin_tickets_v3',
  reviews: 'kr_mock_admin_reviews_v2',
  authUser: 'kr_mock_auth_user_v2',
  reviewedCodes: 'kr_mock_reviewed_codes_v2',
  whatsappSession: 'kr_mock_admin_whatsapp_v1',
} as const

export function simulateLatency(ms = 240): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function readJsonList<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw) as T[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    return structuredClone(fallback)
  }
  return structuredClone(fallback)
}

function writeJsonValue<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    return
  }
}

export function readMockRooms(): RoomDetail[] {
  return readJsonList(STORAGE_KEYS.rooms, mockRoomsData as RoomDetail[])
}

export function writeMockRooms(rooms: RoomDetail[]): void {
  writeJsonValue(STORAGE_KEYS.rooms, rooms)
}

export function readMockAddons(): Addon[] {
  return readJsonList(STORAGE_KEYS.addons, mockAddonsData as Addon[])
}

export function writeMockAddons(addons: Addon[]): void {
  writeJsonValue(STORAGE_KEYS.addons, addons)
}

export function readMockAdminBookings(): AdminBookingItem[] {
  return readJsonList(
    STORAGE_KEYS.bookings,
    mockAdminBookingsData as AdminBookingItem[],
  )
}

export function writeMockAdminBookings(bookings: AdminBookingItem[]): void {
  writeJsonValue(STORAGE_KEYS.bookings, bookings)
}

export function readMockAdminTickets(): AdminTicket[] {
  return readJsonList(
    STORAGE_KEYS.tickets,
    mockAdminTicketsData as AdminTicket[],
  )
}

export function writeMockAdminTickets(tickets: AdminTicket[]): void {
  writeJsonValue(STORAGE_KEYS.tickets, tickets)
}

export function readMockAdminReviews(): AdminReviewItem[] {
  return readJsonList(
    STORAGE_KEYS.reviews,
    mockAdminReviewsData as AdminReviewItem[],
  )
}

export function writeMockAdminReviews(reviews: AdminReviewItem[]): void {
  writeJsonValue(STORAGE_KEYS.reviews, reviews)
}

export function readMockReviewedCodes(): string[] {
  return readJsonList(STORAGE_KEYS.reviewedCodes, [])
}

export function writeMockReviewedCodes(codes: string[]): void {
  writeJsonValue(STORAGE_KEYS.reviewedCodes, codes)
}

export function readMockAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.authUser)
    if (!raw) return null
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function writeMockAuthUser(user: AuthUser | null): void {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.authUser, JSON.stringify(user))
    } else {
      localStorage.removeItem(STORAGE_KEYS.authUser)
    }
  } catch {
    return
  }
}

const MOCK_UNIT_PREFIX_MAP: Record<string, string> = {
  rm_ekonomi: 'E',
  rm_deluxe: 'D',
  rm_exclusive: 'X',
}

function buildDefaultUnitsForRoom(room: RoomDetail): AdminRoomUnit[] {
  const prefix = MOCK_UNIT_PREFIX_MAP[room.id] ?? 'U'
  const total = Math.max(0, room.total_units)
  const softHeld = Math.max(0, room.soft_held_units)
  const occupied = Math.max(0, total - room.available_stock - softHeld)

  return Array.from({ length: total }, (_, index) => {
    const code = `${prefix}${String(index + 1).padStart(2, '0')}`
    const availability =
      index < softHeld
        ? 'soft_held'
        : index < softHeld + occupied
          ? 'occupied'
          : 'available'

    return {
      id: `${room.id}_unit_${code.toLowerCase()}`,
      code,
      status: 'ACTIVE',
      availability,
      current_booking_code: null,
    }
  })
}

function readMockRoomUnitsMap(): Record<string, AdminRoomUnit[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.roomUnits)
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, AdminRoomUnit[]>
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed
      }
    }
  } catch {
    // fallback below
  }

  const defaults: Record<string, AdminRoomUnit[]> = {}
  for (const room of readMockRooms()) {
    defaults[room.id] = buildDefaultUnitsForRoom(room)
  }
  return defaults
}

export function readMockRoomUnits(roomId: string): AdminRoomUnit[] {
  const map = readMockRoomUnitsMap()
  const existing = map[roomId]
  if (Array.isArray(existing)) return existing

  const room = readMockRooms().find((item) => item.id === roomId)
  return room ? buildDefaultUnitsForRoom(room) : []
}

export function writeMockRoomUnits(
  roomId: string,
  units: AdminRoomUnit[],
): void {
  const map = readMockRoomUnitsMap()
  map[roomId] = units
  writeJsonValue(STORAGE_KEYS.roomUnits, map)

  const rooms = readMockRooms()
  const roomIndex = rooms.findIndex((item) => item.id === roomId)
  if (roomIndex !== -1) {
    const activeUnits = units.filter((u) => u.status === 'ACTIVE')
    const availableCount = activeUnits.filter(
      (u) => u.availability === 'available',
    ).length
    const softHeldCount = activeUnits.filter(
      (u) => u.availability === 'soft_held',
    ).length
    rooms[roomIndex] = {
      ...rooms[roomIndex],
      total_units: units.length,
      available_stock: availableCount,
      soft_held_units: softHeldCount,
    }
    writeMockRooms(rooms)
  }
}

const MOCK_NEGATIVE_KEYWORDS = [
  'rusak',
  'lama',
  'kotor',
  'panas',
  'bocor',
  'pelan',
  'lambat',
  'kecewa',
  'buruk',
  'bau',
  'berisik',
]

export function inferMockReviewSentiment(
  rating: number,
  comment: string,
): { sentiment: ReviewSentiment; confidence: number } {
  const lowered = comment.toLowerCase()
  const hasNegativeCue = MOCK_NEGATIVE_KEYWORDS.some((kw) =>
    lowered.includes(kw),
  )
  if (rating <= 2 || (rating === 3 && hasNegativeCue)) {
    return { sentiment: 'NEGATIF', confidence: 0.91 }
  }
  return { sentiment: 'POSITIF', confidence: 0.95 }
}

const DEFAULT_MOCK_WA_SESSION: WhatsAppSessionData = {
  name: 'admin-kos-rindang-session',
  status: 'SCAN_QR_CODE',
}

let inMemoryMockWaSession: WhatsAppSessionData = { ...DEFAULT_MOCK_WA_SESSION }

export function readMockWhatsappSession(): WhatsAppSessionData {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.whatsappSession)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WhatsAppSessionData>
      if (parsed && typeof parsed.name === 'string' && typeof parsed.status === 'string') {
        return { name: parsed.name, status: parsed.status }
      }
    }
  } catch {
    return { ...inMemoryMockWaSession }
  }
  return { ...inMemoryMockWaSession }
}

export function writeMockWhatsappSession(session: WhatsAppSessionData): void {
  inMemoryMockWaSession = { ...session }
  writeJsonValue(STORAGE_KEYS.whatsappSession, session)
}
