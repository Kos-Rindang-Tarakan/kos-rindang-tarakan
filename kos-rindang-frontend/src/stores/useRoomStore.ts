import { create } from 'zustand'
import {
  compareRooms,
  getAddons,
  getRoomDetail,
  getRooms,
  getRoomUnits,
} from '../services/roomService.ts'
import type {
  Addon,
  PublicRoomUnit,
  Room,
  RoomComparisonData,
  RoomDetail,
} from '../types/room.ts'
import { formatUserFriendlyApiError } from '../utils/apiErrorMessages.ts'

export type FacilityFilter = 'all' | 'ac_wifi' | 'dapur_kulkas' | 'hemat_listrik'

export interface RoomCatalogFilters {
  roomTypeId: string
  maxPrice: number | null
  facilityPref: FacilityFilter
  availableOnly: boolean
}

interface RoomState {
  rooms: Room[]
  addons: Addon[]
  isLoadingRooms: boolean
  isLoadingAddons: boolean
  roomsError: string | null
  filters: RoomCatalogFilters
  compareIds: string[]
  detailRoomId: string | null
  detailRoom: RoomDetail | null
  detailUnits: PublicRoomUnit[] | null
  isLoadingDetail: boolean
  detailError: string | null
  comparison: RoomComparisonData | null
  isLoadingComparison: boolean
  comparisonError: string | null
  fetchRooms: (force?: boolean) => Promise<void>
  fetchAddons: (force?: boolean) => Promise<void>
  fetchRoomDetailModal: (roomId: string) => Promise<void>
  fetchRoomComparison: (roomIds?: string[]) => Promise<void>
  setFilters: (partial: Partial<RoomCatalogFilters>) => void
  resetFilters: () => void
  toggleCompareId: (roomId: string) => boolean
}

const DEFAULT_FILTERS: RoomCatalogFilters = {
  roomTypeId: 'all',
  maxPrice: null,
  facilityPref: 'all',
  availableOnly: false,
}

let pendingRoomsFetch: Promise<void> | null = null
let pendingAddonsFetch: Promise<void> | null = null
let activeDetailRequestId = 0
let activeComparisonRequestId = 0

export const useRoomStore = create<RoomState>((set, get) => ({
  rooms: [],
  addons: [],
  isLoadingRooms: false,
  isLoadingAddons: false,
  roomsError: null,
  filters: DEFAULT_FILTERS,
  compareIds: [],
  detailRoomId: null,
  detailRoom: null,
  detailUnits: null,
  isLoadingDetail: false,
  detailError: null,
  comparison: null,
  isLoadingComparison: false,
  comparisonError: null,

  fetchRooms: async (force = false) => {
    if (!force && get().rooms.length > 0) return
    if (!force && pendingRoomsFetch) return pendingRoomsFetch

    set({ isLoadingRooms: true, roomsError: null })
    const request = (async () => {
      try {
        const rooms = await getRooms()
        const currentCompare = get().compareIds.filter((id) =>
          rooms.some((room) => room.id === id),
        )
        const nextCompare =
          currentCompare.length >= 2
            ? currentCompare
            : rooms.slice(0, 3).map((room) => room.id)

        set({
          rooms,
          compareIds: nextCompare,
          isLoadingRooms: false,
        })
      } catch (error) {
        set({
          isLoadingRooms: false,
          roomsError: formatUserFriendlyApiError(error, {
            fallbackMessage: 'Gagal memuat daftar kamar.',
          }),
        })
      }
    })().finally(() => {
      if (pendingRoomsFetch === request) {
        pendingRoomsFetch = null
      }
    })

    pendingRoomsFetch = request
    return request
  },

  fetchAddons: async (force = false) => {
    if (!force && get().addons.length > 0) return
    if (!force && pendingAddonsFetch) return pendingAddonsFetch

    set({ isLoadingAddons: true })
    const request = (async () => {
      try {
        const addons = await getAddons()
        set({ addons, isLoadingAddons: false })
      } catch {
        set({ isLoadingAddons: false })
      }
    })().finally(() => {
      if (pendingAddonsFetch === request) {
        pendingAddonsFetch = null
      }
    })

    pendingAddonsFetch = request
    return request
  },

  fetchRoomDetailModal: async (roomId) => {
    const requestId = ++activeDetailRequestId
    set({
      detailRoomId: roomId,
      detailRoom: null,
      detailUnits: null,
      isLoadingDetail: true,
      detailError: null,
    })

    try {
      const [detail, fetchedUnits] = await Promise.all([
        getRoomDetail(roomId),
        getRoomUnits(roomId)
          .then((res) => res.units)
          .catch(() => null),
      ])
      if (activeDetailRequestId !== requestId) return
      set({
        detailRoom: detail,
        detailUnits: fetchedUnits,
        isLoadingDetail: false,
      })
    } catch (error) {
      if (activeDetailRequestId !== requestId) return
      set({
        isLoadingDetail: false,
        detailError: formatUserFriendlyApiError(error, {
          fallbackMessage: 'Gagal memuat detail kamar.',
        }),
      })
    }
  },

  fetchRoomComparison: async (roomIds) => {
    const targetIds = roomIds ?? get().compareIds
    if (targetIds.length < 2) {
      set({ comparison: null, comparisonError: null, isLoadingComparison: false })
      return
    }

    const requestId = ++activeComparisonRequestId
    set({ isLoadingComparison: true, comparisonError: null })

    try {
      const result = await compareRooms(targetIds)
      if (activeComparisonRequestId !== requestId) return
      set({ comparison: result, isLoadingComparison: false })
    } catch (error) {
      if (activeComparisonRequestId !== requestId) return
      set({
        isLoadingComparison: false,
        comparisonError: formatUserFriendlyApiError(error, {
          fallbackMessage: 'Gagal memuat data perbandingan kamar.',
        }),
      })
    }
  },

  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial },
    })),

  resetFilters: () => set({ filters: DEFAULT_FILTERS }),

  toggleCompareId: (roomId) => {
    const current = get().compareIds
    if (current.includes(roomId)) {
      if (current.length <= 2) return false
      set({ compareIds: current.filter((id) => id !== roomId) })
      return true
    }
    if (current.length >= 3) return false
    set({ compareIds: [...current, roomId] })
    return true
  },
}))
