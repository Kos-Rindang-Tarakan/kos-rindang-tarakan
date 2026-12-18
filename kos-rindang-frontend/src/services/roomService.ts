import { axiosClient } from '../api/axiosClient.ts'
import { ApiRequestError, type ApiResponse } from '../types/api.ts'
import type {
  Addon,
  CalculateCostPayload,
  CalculateCostResult,
  CalculatedDailyAddon,
  PublicRoomUnitsData,
  Room,
  RoomComparisonData,
  RoomDetail,
  RoomQueryParams,
} from '../types/room.ts'
import {
  USE_MOCK,
  readMockAddons,
  readMockRoomUnits,
  readMockRooms,
  simulateLatency,
} from './mockHelper.ts'

export async function getRooms(params: RoomQueryParams = {}): Promise<Room[]> {
  if (USE_MOCK) {
    await simulateLatency(200)
    const allRooms = readMockRooms()
    return allRooms
      .filter((room) => {
        if (params.available_only && room.available_stock <= 0) return false
        if (
          typeof params.max_price === 'number' &&
          params.max_price > 0 &&
          room.monthly_price > params.max_price
        ) {
          return false
        }
        return true
      })
      .map(
        ({
          id,
          name,
          monthly_price,
          total_units,
          available_stock,
          soft_held_units,
          facilities,
          thumbnail_key,
        }) => ({
          id,
          name,
          monthly_price,
          total_units,
          available_stock,
          soft_held_units,
          facilities,
          thumbnail_key,
        }),
      )
  }

  const queryParams: Record<string, string | number | boolean> = {}
  if (params.available_only) queryParams.available_only = true
  if (typeof params.max_price === 'number' && params.max_price > 0) {
    queryParams.max_price = params.max_price
  }

  const response = await axiosClient.get<ApiResponse<Room[]>>('/rooms', {
    params: queryParams,
  })
  return response.data.data
}

const pendingRoomDetailRequests = new Map<string, Promise<RoomDetail>>()
const pendingRoomUnitsRequests = new Map<string, Promise<PublicRoomUnitsData>>()
const pendingRoomCompareRequests = new Map<
  string,
  Promise<RoomComparisonData>
>()

export async function getRoomUnits(roomId: string): Promise<PublicRoomUnitsData> {
  const pending = pendingRoomUnitsRequests.get(roomId)
  if (pending) return pending

  const request = (async () => {
    if (USE_MOCK) {
      await simulateLatency(160)
      const room = readMockRooms().find((item) => item.id === roomId)
      if (!room) {
        throw new ApiRequestError(
          'Data tipe kamar tidak ditemukan',
          404,
          'ROOM_NOT_FOUND',
        )
      }

      const units = readMockRoomUnits(roomId)
        .filter((unit) => unit.status === 'ACTIVE')
        .map(({ id, code, availability }) => ({ id, code, availability }))

      return {
        room_id: room.id,
        units,
      }
    }

    const response = await axiosClient.get<ApiResponse<PublicRoomUnitsData>>(
      `/rooms/${encodeURIComponent(roomId)}/units`,
    )
    return response.data.data
  })().finally(() => {
    if (pendingRoomUnitsRequests.get(roomId) === request) {
      pendingRoomUnitsRequests.delete(roomId)
    }
  })

  pendingRoomUnitsRequests.set(roomId, request)
  return request
}

export async function getRoomDetail(roomId: string): Promise<RoomDetail> {
  const pending = pendingRoomDetailRequests.get(roomId)
  if (pending) return pending

  const request = (async () => {
    if (USE_MOCK) {
      await simulateLatency(180)
      const found = readMockRooms().find((room) => room.id === roomId)
      if (!found) {
        throw new ApiRequestError(
          'Tipe kamar tidak ditemukan',
          404,
          'ROOM_NOT_FOUND',
        )
      }
      return found
    }

    const response = await axiosClient.get<ApiResponse<RoomDetail>>(
      `/rooms/${encodeURIComponent(roomId)}`,
    )
    return response.data.data
  })().finally(() => {
    if (pendingRoomDetailRequests.get(roomId) === request) {
      pendingRoomDetailRequests.delete(roomId)
    }
  })

  pendingRoomDetailRequests.set(roomId, request)
  return request
}

export async function compareRooms(roomIds: string[]): Promise<RoomComparisonData> {
  const key = roomIds.join(',')
  const pending = pendingRoomCompareRequests.get(key)
  if (pending) return pending

  const request = (async () => {
    if (USE_MOCK) {
      await simulateLatency(180)
      if (roomIds.length < 2 || roomIds.length > 3) {
        throw new ApiRequestError(
          'Pilih minimal 2 hingga maksimal 3 tipe kamar untuk dibandingkan',
          400,
          'VALIDATION_ERROR',
        )
      }

      const allRooms = readMockRooms()
      const selectedRooms = roomIds
        .map((id) => allRooms.find((room) => room.id === id))
        .filter((room): room is RoomDetail => Boolean(room))

      if (selectedRooms.length !== roomIds.length) {
        throw new ApiRequestError(
          'Salah satu tipe kamar tidak ditemukan',
          404,
          'ROOM_NOT_FOUND',
        )
      }

      const featureSet = new Set<string>()
      selectedRooms.forEach((room) => {
        room.facilities.forEach((facility) => featureSet.add(facility))
      })
      const allFeatures = Array.from(featureSet)

      return {
        compared_count: selectedRooms.length,
        all_features: allFeatures,
        rooms: selectedRooms.map((room) => ({
          id: room.id,
          name: room.name,
          monthly_price: room.monthly_price,
          available_stock: room.available_stock,
          feature_matrix: Object.fromEntries(
            allFeatures.map((feature) => [
              feature,
              room.facilities.includes(feature),
            ]),
          ),
        })),
      }
    }

    const response = await axiosClient.get<ApiResponse<RoomComparisonData>>(
      '/rooms/compare',
      {
        params: { ids: key },
      },
    )
    return response.data.data
  })().finally(() => {
    if (pendingRoomCompareRequests.get(key) === request) {
      pendingRoomCompareRequests.delete(key)
    }
  })

  pendingRoomCompareRequests.set(key, request)
  return request
}

export async function getAddons(): Promise<Addon[]> {
  if (USE_MOCK) {
    await simulateLatency(160)
    return readMockAddons()
  }

  const response = await axiosClient.get<ApiResponse<Addon[]>>('/addons')
  return response.data.data
}

export async function calculateCost(
  payload: CalculateCostPayload,
): Promise<CalculateCostResult> {
  if (USE_MOCK) {
    await simulateLatency(160)

    if (!Number.isInteger(payload.duration_months) || payload.duration_months < 1) {
      throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', [
        { field: 'duration_months', issue: 'Durasi sewa minimal 1 bulan' },
      ])
    }

    const room = readMockRooms().find((item) => item.id === payload.room_id)
    if (!room) {
      throw new ApiRequestError(
        'Kamar atau fasilitas tambahan tidak ditemukan',
        404,
        'RESOURCE_NOT_FOUND',
      )
    }

    const allAddons = readMockAddons()
    const selectedMonthlyAddons = allAddons.filter(
      (addon) =>
        addon.pricing_unit === 'MONTH' && payload.addon_ids.includes(addon.id),
    )

    const calculatedDailyAddons: CalculatedDailyAddon[] = []
    for (const item of payload.daily_addons) {
      if (
        !Number.isInteger(item.estimated_days) ||
        item.estimated_days < 1 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', [
          {
            field: 'daily_addons',
            issue: 'Estimasi hari dan jumlah add-on harian minimal 1',
          },
        ])
      }
      const matched = allAddons.find(
        (addon) => addon.id === item.addon_id && addon.pricing_unit === 'DAY',
      )
      if (!matched) {
        throw new ApiRequestError(
          'Kamar atau fasilitas tambahan tidak ditemukan',
          404,
          'RESOURCE_NOT_FOUND',
        )
      }
      calculatedDailyAddons.push({
        id: matched.id,
        name: matched.name,
        price: matched.price,
        pricing_unit: matched.pricing_unit,
        estimated_days: item.estimated_days,
        quantity: item.quantity,
        subtotal: matched.price * item.estimated_days * item.quantity,
      })
    }

    const roomTotal = room.monthly_price * payload.duration_months
    const monthlyAddonsTotal = selectedMonthlyAddons.reduce(
      (acc, addon) => acc + addon.price * payload.duration_months,
      0,
    )
    const monthlySubtotal = roomTotal + monthlyAddonsTotal
    const dailyAddonsSubtotal = calculatedDailyAddons.reduce(
      (acc, addon) => acc + addon.subtotal,
      0,
    )
    const grandTotal = monthlySubtotal + dailyAddonsSubtotal

    const breakdown = [
      {
        label: `Sewa Kamar (${payload.duration_months} bulan)`,
        amount: roomTotal,
      },
      ...selectedMonthlyAddons.map((addon) => ({
        label: `${addon.name} (${payload.duration_months} bulan)`,
        amount: addon.price * payload.duration_months,
      })),
      ...calculatedDailyAddons.map((addon) => ({
        label:
          addon.quantity > 1
            ? `${addon.name} (estimasi ${addon.estimated_days} hari × ${addon.quantity})`
            : `${addon.name} (estimasi ${addon.estimated_days} hari)`,
        amount: addon.subtotal,
      })),
    ]

    return {
      room: {
        id: room.id,
        name: room.name,
        monthly_price: room.monthly_price,
      },
      addons: selectedMonthlyAddons,
      daily_addons: calculatedDailyAddons,
      duration_months: payload.duration_months,
      monthly_subtotal: monthlySubtotal,
      daily_addons_subtotal: dailyAddonsSubtotal,
      grand_total: grandTotal,
      breakdown,
    }
  }

  const response = await axiosClient.post<ApiResponse<CalculateCostResult>>(
    '/rooms/calculate',
    payload,
  )
  return response.data.data
}
