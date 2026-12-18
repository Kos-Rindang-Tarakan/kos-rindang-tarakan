import type { DailyAddonSelection } from './room.ts'

export type BookingStatus =
  | 'PENDING_SOFT_HOLD'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMPLETED'

export interface CreateBookingPayload {
  room_id: string
  unit_id?: string
  customer_name: string
  customer_phone: string
  occupation: string
  check_in_date: string
  duration_months: number
  addon_ids: string[]
  daily_addons: DailyAddonSelection[]
}

export interface CreateBookingResult {
  booking_id: string
  booking_code: string
  status: BookingStatus
  room_name: string
  unit_code?: string | null
  duration_months: number
  total_estimated_cost: number
  soft_hold_expires_at: string
  whatsapp_confirm_url: string
}

export interface BookingTrackingData {
  booking_code: string
  status: BookingStatus
  room_name: string
  unit_code?: string | null
  customer_name: string
  check_in_date: string
  duration_months: number
  total_estimated_cost: number
  can_submit_review: boolean
}
