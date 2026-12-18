import type { ConvertedWebpResult } from '../utils/image/index.ts'
import type { BookingStatus } from './booking.ts'
import type {
  Addon,
  AddonPricingUnit,
  RoomDetail,
  UnitAvailability,
} from './room.ts'

export interface PaginationMeta {
  page: number
  limit: number
  total_items: number
  total_pages: number
}

export interface AdminBookingItem {
  id: string
  booking_code: string
  status: BookingStatus
  customer_name: string
  customer_phone: string
  occupation: string
  room_id: string
  room_name: string
  unit_code?: string | null
  check_in_date: string
  duration_months: number
  total_estimated_cost: number
  created_at: string
}

export interface AdminBookingQueryParams {
  status?: BookingStatus | ''
  page?: number
  limit?: number
}

export interface AdminBookingListData {
  items: AdminBookingItem[]
  pagination: PaginationMeta
}

export interface ApproveBookingPayload {
  admin_note?: string
}

export interface ApproveBookingResult {
  booking_id: string
  booking_code: string
  status: 'APPROVED'
  room_id: string
  remaining_stock: number
}

export interface RejectBookingPayload {
  reason: string
}

export interface RejectBookingResult {
  booking_id: string
  status: 'REJECTED'
}

export interface CompleteBookingResult {
  booking_id: string
  booking_code: string
  status: 'COMPLETED'
}

export interface AdminRoomPayload {
  name: string
  description?: string | null
  monthly_price: number
  facilities: string[]
  thumbnail_key?: string | null
  gallery_keys: string[]
}

export type AdminRoomUpdatePayload = Partial<AdminRoomPayload>

export interface AdminAddonPayload {
  name: string
  price: number
  pricing_unit: AddonPricingUnit
}

export type AdminAddonUpdatePayload = Partial<AdminAddonPayload>

export type TicketPriority = 'HIGH' | 'MEDIUM'
export type TicketStatus = 'OPEN' | 'RESOLVED'

export interface AdminTicket {
  id: string
  sender_contact: string
  message: string
  priority: TicketPriority | string | null
  category: string | null
  room_number: string | null
  summary: string | null
  status: TicketStatus
  resolved_at: string | null
  created_at: string
}

export interface ResolveTicketResult {
  id: string
  status: 'RESOLVED'
}

export type ReviewSentiment = 'POSITIF' | 'NEGATIF' | 'NETRAL'

export interface AdminReviewItem {
  id: string
  booking_code: string
  room_name: string
  rating: number
  comment: string
  sentiment: ReviewSentiment | null
  confidence_score: number | null
  created_at: string
}

export interface AdminReviewSummary {
  total_reviews: number
  positive_count: number
  negative_count: number
  positive_percentage: number
}

export interface AdminReviewAnalyticsData {
  summary: AdminReviewSummary
  items: AdminReviewItem[]
}

export interface BackfillSentimentResult {
  processed: number
  updated: number
  failed: number
}

export interface AdminKpiData {
  total_rooms: number
  occupied_rooms: number
  available_rooms: number
  occupancy_rate_percentage: number
  pending_bookings_count: number
  open_tickets_count: number
  positive_sentiment_percentage: number
}

export interface ForecastHistoricalPoint {
  month: string
  occupancy_rate: number
}

export interface ForecastPredictedPoint {
  month: string
  predicted_occupancy_rate: number
  lower_bound: number
  upper_bound: number
}

export interface OccupancyForecastData {
  total_rooms: number
  historical: ForecastHistoricalPoint[]
  forecast: ForecastPredictedPoint[]
  warnings: string[]
}

export type WhatsAppSessionStatus =
  | 'WORKING'
  | 'SCAN_QR_CODE'
  | 'STARTING'
  | 'STOPPED'
  | 'FAILED'
  | 'NOT_CREATED'
  | (string & {})

export interface WhatsAppSessionData {
  name: string
  status: WhatsAppSessionStatus
}

export interface WhatsAppQrData {
  status: WhatsAppSessionStatus
  qr: string | null
}

export interface PresignRoomImagePayload {
  room_id: string
}

export interface PresignedRoomImageData {
  key: string
  upload_url: string
  expires_in: number
}

export interface UploadedRoomImageResult {
  key: string
  previewUrl: string
  originalSizeBytes: number
  convertedSizeBytes: number
}

export interface RoomMediaDraftItem {
  id: string
  key?: string
  pendingWebp?: ConvertedWebpResult
}

export interface RoomFormSubmitData {
  roomPayload: Omit<AdminRoomPayload, 'thumbnail_key' | 'gallery_keys'>
  thumbnailItem: RoomMediaDraftItem | null
  galleryItems: RoomMediaDraftItem[]
  onProgress?: (statusText: string) => void
}

export type RoomUnitStatus = 'ACTIVE' | 'INACTIVE'

export interface AdminRoomUnit {
  id: string
  code: string
  status: RoomUnitStatus
  availability: UnitAvailability
  current_booking_code: string | null
}

export interface CreateAdminRoomUnitPayload {
  code: string
}

export interface UpdateAdminRoomUnitPayload {
  code?: string
  status?: RoomUnitStatus
}

export type AdminRoomRecord = RoomDetail
export type AdminAddonRecord = Addon
