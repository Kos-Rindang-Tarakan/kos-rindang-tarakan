export interface Room {
  id: string
  name: string
  monthly_price: number
  total_units: number
  available_stock: number
  soft_held_units: number
  facilities: string[]
  /** Object key S3/R2 (mis. `rooms/...`) atau URL gambar jika telah diekspansi backend. */
  thumbnail_key: string | null
}

export interface RoomDetail extends Room {
  description: string | null
  /** Daftar object key S3/R2 atau URL gambar tambahan untuk galeri detail kamar. */
  gallery_keys: string[]
}

export type UnitAvailability = 'available' | 'occupied' | 'soft_held'

export interface PublicRoomUnit {
  id: string
  code: string
  availability: UnitAvailability
}

export interface PublicRoomUnitsData {
  room_id: string
  units: PublicRoomUnit[]
}

export interface RoomQueryParams {
  available_only?: boolean
  max_price?: number
}

export type AddonPricingUnit = 'MONTH' | 'DAY'

export interface Addon {
  id: string
  name: string
  price: number
  pricing_unit: AddonPricingUnit
}

export interface DailyAddonSelection {
  addon_id: string
  estimated_days: number
  quantity: number
}

export interface CalculatedDailyAddon {
  id: string
  name: string
  price: number
  pricing_unit: AddonPricingUnit
  estimated_days: number
  quantity: number
  subtotal: number
}

export interface RoomComparisonItem {
  id: string
  name: string
  monthly_price: number
  available_stock: number
  feature_matrix: Record<string, boolean>
}

export interface RoomComparisonData {
  compared_count: number
  all_features: string[]
  rooms: RoomComparisonItem[]
}

export interface CalculateCostPayload {
  room_id: string
  duration_months: number
  addon_ids: string[]
  daily_addons: DailyAddonSelection[]
}

export interface CalculateCostBreakdownItem {
  label: string
  amount: number
}

export interface CalculateCostResult {
  room: {
    id: string
    name: string
    monthly_price: number
  }
  addons: Addon[]
  daily_addons: CalculatedDailyAddon[]
  duration_months: number
  monthly_subtotal: number
  daily_addons_subtotal: number
  grand_total: number
  breakdown: CalculateCostBreakdownItem[]
}
