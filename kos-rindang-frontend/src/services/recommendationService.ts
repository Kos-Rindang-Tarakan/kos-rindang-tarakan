import { AI_CHAT_TIMEOUT_MS, axiosClient } from '../api/axiosClient.ts'
import { ApiRequestError, type ApiResponse } from '../types/api.ts'
import {
  RECOMMENDATION_EXTRA_FACILITIES,
  RECOMMENDATION_GENDERS,
  RECOMMENDATION_MAIN_REASONS,
  RECOMMENDATION_OCCUPATION_CATEGORIES,
  type RecommendationItem,
  type RecommendationPayload,
  type RecommendationResult,
} from '../types/recommendation.ts'
import {
  USE_MOCK,
  readMockAddons,
  readMockRooms,
  simulateLatency,
} from './mockHelper.ts'

function significantTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length > 3),
  )
}

function sharesToken(text: string, tokens: Set<string>): boolean {
  for (const token of significantTokens(text)) {
    if (tokens.has(token)) return true
  }
  return false
}

function validateMockPayload(payload: RecommendationPayload): void {
  const issues: Array<{ field: string; issue: string }> = []

  if (!RECOMMENDATION_OCCUPATION_CATEGORIES.includes(payload.occupation_category)) {
    issues.push({
      field: 'occupation_category',
      issue: 'Kategori pekerjaan tidak valid',
    })
  }
  if (!RECOMMENDATION_GENDERS.includes(payload.gender)) {
    issues.push({
      field: 'gender',
      issue: 'Jenis kelamin tidak valid',
    })
  }
  if (!RECOMMENDATION_MAIN_REASONS.includes(payload.main_reason)) {
    issues.push({
      field: 'main_reason',
      issue: 'Alasan utama memilih kos tidak valid',
    })
  }
  if (!RECOMMENDATION_EXTRA_FACILITIES.includes(payload.desired_extra_facility)) {
    issues.push({
      field: 'desired_extra_facility',
      issue: 'Fasilitas tambahan yang diinginkan tidak valid',
    })
  }
  if (!Number.isInteger(payload.age) || payload.age < 15 || payload.age > 80) {
    issues.push({
      field: 'age',
      issue: 'Usia harus bilangan bulat antara 15 hingga 80 tahun',
    })
  }
  if (
    !Number.isFinite(payload.distance_to_work_km) ||
    payload.distance_to_work_km < 0 ||
    payload.distance_to_work_km > 100
  ) {
    issues.push({
      field: 'distance_to_work_km',
      issue: 'Jarak ke tempat kerja harus antara 0 hingga 100 km',
    })
  }

  if (issues.length > 0) {
    throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', issues)
  }
}

export async function getRecommendations(
  payload: RecommendationPayload,
): Promise<RecommendationResult> {
  if (USE_MOCK) {
    await simulateLatency(220)
    validateMockPayload(payload)

    const rooms = readMockRooms()
    const addons = readMockAddons()

    let exclusiveScore = 0.5
    if (
      payload.occupation_category === 'Pekerja kantoran' ||
      payload.occupation_category === 'Wirausaha/Freelance'
    ) {
      exclusiveScore += 0.14
    } else if (payload.occupation_category === 'Mahasiswa') {
      exclusiveScore -= 0.22
    }
    if (payload.main_reason === 'Harga') {
      exclusiveScore -= 0.24
    } else if (
      payload.main_reason === 'Fasilitas' ||
      payload.main_reason === 'Lokasi dekat tempat kerja'
    ) {
      exclusiveScore += 0.12
    }
    if (payload.age >= 27) {
      exclusiveScore += 0.08
    }

    const exclusiveProb = Number(
      Math.max(0.08, Math.min(0.92, exclusiveScore)).toFixed(4),
    )
    const standarProb = Number((1 - exclusiveProb).toFixed(4))
    const isExclusive = exclusiveProb >= standarProb

    const warnings: string[] = []
    if (payload.age < 21 || payload.age > 40) {
      warnings.push(
        `Usia ${payload.age} di luar rentang data latih (21-40), hasil kurang dapat diandalkan.`,
      )
    }
    if (payload.distance_to_work_km < 0.9 || payload.distance_to_work_km > 9) {
      warnings.push(
        `Jarak ke tempat kerja ${payload.distance_to_work_km} di luar rentang data latih (0.9-9), hasil kurang dapat diandalkan.`,
      )
    }
    if (Math.abs(exclusiveProb - standarProb) < 0.1) {
      warnings.push(
        'Peluang kedua tipe hampir sama, rekomendasi belum meyakinkan.',
      )
    }

    const desiredTokens =
      payload.desired_extra_facility === 'Tidak ada'
        ? new Set<string>()
        : significantTokens(payload.desired_extra_facility)

    const suggestedAddons = addons
      .filter((addon) => sharesToken(addon.name, desiredTokens))
      .map((addon) => ({
        id: addon.id,
        name: addon.name,
        price: addon.price,
        pricing_unit: addon.pricing_unit,
      }))

    const targetNames = isExclusive ? ['Exclusive'] : ['Ekonomi', 'Deluxe']
    const recommendations: RecommendationItem[] = targetNames
      .map((typeName) =>
        rooms.find((room) => room.name.toLowerCase() === typeName.toLowerCase()),
      )
      .filter((room): room is NonNullable<typeof room> => Boolean(room))
      .map((room, index) => ({
        rank: index + 1,
        room_id: room.id,
        room_name: room.name,
        monthly_price: room.monthly_price,
        available_stock: room.available_stock,
        match_score: isExclusive ? exclusiveProb : standarProb,
        matched_facilities: room.facilities.filter((facility) =>
          sharesToken(facility, desiredTokens),
        ),
        suggested_addons: suggestedAddons,
      }))

    return {
      recommendations,
      warnings,
    }
  }

  const response = await axiosClient.post<ApiResponse<RecommendationResult>>(
    '/recommendations',
    payload,
    {
      timeout: AI_CHAT_TIMEOUT_MS,
    },
  )
  return response.data.data
}
