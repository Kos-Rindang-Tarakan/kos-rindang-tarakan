import type { Addon } from './room.ts'

export const RECOMMENDATION_OCCUPATION_CATEGORIES = [
  'Mahasiswa',
  'Pekerja kantoran',
  'Pekerja lapangan/ritel',
  'Wirausaha/Freelance',
] as const

export const RECOMMENDATION_GENDERS = ['Laki-laki', 'Perempuan'] as const

export const RECOMMENDATION_MAIN_REASONS = [
  'Fasilitas',
  'Harga',
  'Keamanan',
  'Kebersihan/lingkungan',
  'Lokasi dekat tempat kerja',
] as const

export const RECOMMENDATION_EXTRA_FACILITIES = [
  'Tidak ada',
  'WiFi lebih cepat',
  'Air panas',
  'Dapur bersama',
  'Mesin cuci/laundry',
  'Parkir lebih luas',
  'Ruang kerja bersama',
] as const

export type RecommendationOccupationCategory =
  (typeof RECOMMENDATION_OCCUPATION_CATEGORIES)[number]
export type RecommendationGender = (typeof RECOMMENDATION_GENDERS)[number]
export type RecommendationMainReason =
  (typeof RECOMMENDATION_MAIN_REASONS)[number]
export type RecommendationExtraFacility =
  (typeof RECOMMENDATION_EXTRA_FACILITIES)[number]

export interface RecommendationPayload {
  occupation_category: RecommendationOccupationCategory
  gender: RecommendationGender
  main_reason: RecommendationMainReason
  desired_extra_facility: RecommendationExtraFacility
  age: number
  distance_to_work_km: number
}

export interface RecommendationItem {
  rank: number
  room_id: string
  room_name: string
  monthly_price: number
  available_stock: number
  match_score: number
  matched_facilities: string[]
  suggested_addons: Addon[]
}

export interface RecommendationResult {
  recommendations: RecommendationItem[]
  warnings: string[]
}
