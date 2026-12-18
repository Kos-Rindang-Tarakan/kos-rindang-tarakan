import { create } from 'zustand'
import {
  createAdminAddon,
  createAdminRoom,
  createAdminRoomUnit,
  deleteAdminAddon,
  deleteAdminRoom,
  deleteAdminRoomUnit,
  getAdminAddons,
  getAdminRoomUnits,
  getAdminRooms,
  updateAdminAddon,
  updateAdminRoom,
  updateAdminRoomUnit,
  uploadConvertedWebpRoomImage,
} from '../../services/admin/adminMasterService.ts'
import type {
  AdminAddonPayload,
  AdminAddonUpdatePayload,
  AdminRoomPayload,
  AdminRoomUnit,
  AdminRoomUpdatePayload,
  CreateAdminRoomUnitPayload,
  RoomFormSubmitData,
  RoomMediaDraftItem,
  UpdateAdminRoomUnitPayload,
} from '../../types/admin.ts'
import { ApiRequestError } from '../../types/api.ts'
import type { Addon, RoomDetail } from '../../types/room.ts'
import { formatUserFriendlyApiError } from '../../utils/apiErrorMessages.ts'
import { useRoomStore } from '../useRoomStore.ts'
import { useAdminOperationsStore } from './useAdminOperationsStore.ts'

let pendingRoomsFetch: Promise<RoomDetail[]> | null = null
let pendingAddonsFetch: Promise<Addon[]> | null = null
let activeAdminUnitsRequestId = 0

export function formatMasterErrorMessage(
  error: unknown,
  fallback: string,
): string {
  return formatUserFriendlyApiError(error, {
    fallbackMessage: fallback,
    statusMessages: {
      401: 'Anda tidak memiliki izin akses untuk memuat data ini.',
      403: 'Anda tidak memiliki izin akses untuk memuat data ini.',
    },
  })
}

export class RoomMediaPartialSaveError extends Error {
  readonly persistedRoom: RoomDetail | null
  readonly thumbnailItem: RoomMediaDraftItem | null
  readonly galleryItems: RoomMediaDraftItem[]

  constructor(
    message: string,
    persistedRoom: RoomDetail | null,
    thumbnailItem: RoomMediaDraftItem | null,
    galleryItems: RoomMediaDraftItem[],
  ) {
    super(message)
    this.name = 'RoomMediaPartialSaveError'
    this.persistedRoom = persistedRoom
    this.thumbnailItem = thumbnailItem
    this.galleryItems = galleryItems
  }
}

export function applyUploadedKeysToItem(
  item: RoomMediaDraftItem,
  uploadedKeys: Map<string, string>,
): RoomMediaDraftItem {
  const uploadedKey = uploadedKeys.get(item.id)
  if (!uploadedKey) return item
  return {
    id: uploadedKey,
    key: uploadedKey,
  }
}

interface FetchOptions {
  force?: boolean
}

function refreshRoomCatalogAndKpi(
  fetchAdminRooms: (options?: FetchOptions) => Promise<void>,
): Promise<unknown> {
  return Promise.all([
    fetchAdminRooms({ force: true }),
    useRoomStore.getState().fetchRooms(true),
    useAdminOperationsStore.getState().fetchKpi({ force: true }),
  ])
}

interface AdminMasterState {
  rooms: RoomDetail[]
  addons: Addon[]
  roomUnitsByRoomId: Record<string, AdminRoomUnit[]>
  loadingUnitsRoomId: string | null
  unitsError: string | null
  isLoadingRooms: boolean
  isLoadingAddons: boolean
  isSaving: boolean
  roomsError: string | null
  addonsError: string | null
  fetchRooms: (options?: FetchOptions) => Promise<void>
  fetchAddons: (options?: FetchOptions) => Promise<void>
  addRoom: (payload: AdminRoomPayload) => Promise<RoomDetail>
  editRoom: (
    roomId: string,
    payload: AdminRoomUpdatePayload,
  ) => Promise<RoomDetail>
  saveRoomWithMedia: (
    editingRoomId: string | null,
    data: RoomFormSubmitData,
  ) => Promise<RoomDetail>
  removeRoom: (roomId: string) => Promise<void>
  fetchRoomUnits: (roomId: string) => Promise<AdminRoomUnit[]>
  addRoomUnit: (
    roomId: string,
    payload: CreateAdminRoomUnitPayload,
  ) => Promise<AdminRoomUnit>
  editRoomUnit: (
    roomId: string,
    unitId: string,
    payload: UpdateAdminRoomUnitPayload,
  ) => Promise<AdminRoomUnit>
  removeRoomUnit: (roomId: string, unitId: string) => Promise<void>
  addAddon: (payload: AdminAddonPayload) => Promise<Addon>
  editAddon: (
    addonId: string,
    payload: AdminAddonUpdatePayload,
  ) => Promise<Addon>
  removeAddon: (addonId: string) => Promise<void>
}

export const useAdminMasterStore = create<AdminMasterState>((set, get) => ({
  rooms: [],
  addons: [],
  roomUnitsByRoomId: {},
  loadingUnitsRoomId: null,
  unitsError: null,
  isLoadingRooms: false,
  isLoadingAddons: false,
  isSaving: false,
  roomsError: null,
  addonsError: null,

  fetchRooms: async (options) => {
    const request =
      !options?.force && pendingRoomsFetch
        ? pendingRoomsFetch
        : getAdminRooms()
    pendingRoomsFetch = request
    set({ isLoadingRooms: true, roomsError: null })
    try {
      const rooms = await request
      if (pendingRoomsFetch !== request) return
      set({ rooms, isLoadingRooms: false })
    } catch (error) {
      if (pendingRoomsFetch !== request) return
      set({
        isLoadingRooms: false,
        roomsError: formatMasterErrorMessage(
          error,
          'Gagal memuat master tipe kamar.',
        ),
      })
    } finally {
      if (pendingRoomsFetch === request) {
        pendingRoomsFetch = null
      }
    }
  },

  fetchAddons: async (options) => {
    const request =
      !options?.force && pendingAddonsFetch
        ? pendingAddonsFetch
        : getAdminAddons()
    pendingAddonsFetch = request
    set({ isLoadingAddons: true, addonsError: null })
    try {
      const addons = await request
      if (pendingAddonsFetch !== request) return
      set({ addons, isLoadingAddons: false })
    } catch (error) {
      if (pendingAddonsFetch !== request) return
      set({
        isLoadingAddons: false,
        addonsError: formatMasterErrorMessage(
          error,
          'Gagal memuat daftar fasilitas tambahan.',
        ),
      })
    } finally {
      if (pendingAddonsFetch === request) {
        pendingAddonsFetch = null
      }
    }
  },

  addRoom: async (payload) => {
    set({ isSaving: true })
    try {
      const created = await createAdminRoom(payload)
      await Promise.all([
        get().fetchRooms({ force: true }),
        useRoomStore.getState().fetchRooms(true),
        useAdminOperationsStore.getState().fetchKpi({ force: true }),
      ])
      return created
    } finally {
      set({ isSaving: false })
    }
  },

  editRoom: async (roomId, payload) => {
    set({ isSaving: true })
    try {
      const updated = await updateAdminRoom(roomId, payload)
      await Promise.all([
        get().fetchRooms({ force: true }),
        useRoomStore.getState().fetchRooms(true),
        useAdminOperationsStore.getState().fetchKpi({ force: true }),
      ])
      return updated
    } finally {
      set({ isSaving: false })
    }
  },

  saveRoomWithMedia: async (editingRoomId, data) => {
    set({ isSaving: true })
    try {
      let createdRoom: RoomDetail | null = null
      if (!editingRoomId) {
        data.onProgress?.('Menyimpan data tipe kamar baru...')
        createdRoom = await createAdminRoom({
          ...data.roomPayload,
          thumbnail_key: null,
          gallery_keys: [],
        })
      }

      const targetRoomId = createdRoom ? createdRoom.id : editingRoomId
      if (!targetRoomId) {
        throw new ApiRequestError(
          'ID tipe kamar tidak tersedia untuk unggah gambar.',
          400,
          'ROOM_ID_REQUIRED_FOR_PRESIGN',
        )
      }

      const uploadedKeys = new Map<string, string>()
      const pendingQueue = [data.thumbnailItem, ...data.galleryItems].filter(
        (item): item is RoomMediaDraftItem =>
          Boolean(item && item.pendingWebp && !item.key),
      )

      try {
        for (let index = 0; index < pendingQueue.length; index++) {
          const item = pendingQueue[index]
          data.onProgress?.(
            `Mengunggah foto ke folder kamar (${index + 1}/${pendingQueue.length})...`,
          )
          const uploaded = await uploadConvertedWebpRoomImage(
            item.pendingWebp!,
            targetRoomId,
          )
          uploadedKeys.set(item.id, uploaded.key)
        }
      } catch (uploadError) {
        const nextThumb = data.thumbnailItem
          ? applyUploadedKeysToItem(data.thumbnailItem, uploadedKeys)
          : null
        const nextGallery = data.galleryItems.map((item) =>
          applyUploadedKeysToItem(item, uploadedKeys),
        )
        const partialThumbKey = nextThumb?.key?.trim() || null
        const partialGalleryKeys = nextGallery
          .map((item) => item.key?.trim() || '')
          .filter(Boolean)

        let persistedRoom = createdRoom
        if (createdRoom && (partialThumbKey || partialGalleryKeys.length > 0)) {
          try {
            persistedRoom = await updateAdminRoom(createdRoom.id, {
              thumbnail_key: partialThumbKey,
              gallery_keys: partialGalleryKeys,
            })
          } catch {
            persistedRoom = createdRoom
          }
        }

        if (createdRoom) {
          await Promise.allSettled([
            get().fetchRooms({ force: true }),
            useRoomStore.getState().fetchRooms(true),
            useAdminOperationsStore.getState().fetchKpi({ force: true }),
          ])
        }

        const reason = formatMasterErrorMessage(
          uploadError,
          'Gagal mengunggah foto kamar. Silakan coba lagi.',
        )

        if (createdRoom || uploadedKeys.size > 0) {
          const prefix = createdRoom
            ? `Tipe kamar "${createdRoom.name}" sudah dibuat, tetapi unggah foto gagal: ${reason}`
            : reason
          throw new RoomMediaPartialSaveError(
            prefix,
            persistedRoom,
            nextThumb,
            nextGallery,
          )
        }

        throw uploadError
      }

      const finalThumbnailItem = data.thumbnailItem
        ? applyUploadedKeysToItem(data.thumbnailItem, uploadedKeys)
        : null
      const finalGalleryItems = data.galleryItems.map((item) =>
        applyUploadedKeysToItem(item, uploadedKeys),
      )
      const finalThumbnailKey = finalThumbnailItem?.key?.trim() || null
      const finalGalleryKeys = finalGalleryItems
        .map((item) => item.key?.trim() || '')
        .filter(Boolean)

      let savedRoom: RoomDetail
      if (createdRoom && !finalThumbnailKey && finalGalleryKeys.length === 0) {
        savedRoom = createdRoom
      } else {
        data.onProgress?.('Menyimpan galeri foto kamar...')
        const updatePayload: AdminRoomUpdatePayload = editingRoomId
          ? {
              ...data.roomPayload,
              thumbnail_key: finalThumbnailKey,
              gallery_keys: finalGalleryKeys,
            }
          : {
              thumbnail_key: finalThumbnailKey,
              gallery_keys: finalGalleryKeys,
            }
        savedRoom = await updateAdminRoom(targetRoomId, updatePayload)
      }

      await refreshRoomCatalogAndKpi(get().fetchRooms)
      return savedRoom
    } finally {
      set({ isSaving: false })
    }
  },

  removeRoom: async (roomId) => {
    set({ isSaving: true })
    try {
      await deleteAdminRoom(roomId)
      await refreshRoomCatalogAndKpi(get().fetchRooms)
    } finally {
      set({ isSaving: false })
    }
  },

  fetchRoomUnits: async (roomId) => {
    const requestId = ++activeAdminUnitsRequestId
    set({ loadingUnitsRoomId: roomId, unitsError: null })
    try {
      const units = await getAdminRoomUnits(roomId)
      if (activeAdminUnitsRequestId === requestId) {
        set((state) => ({
          roomUnitsByRoomId: {
            ...state.roomUnitsByRoomId,
            [roomId]: units,
          },
          loadingUnitsRoomId: null,
          unitsError: null,
        }))
      }
      return units
    } catch (error) {
      if (activeAdminUnitsRequestId === requestId) {
        set({
          loadingUnitsRoomId: null,
          unitsError: formatMasterErrorMessage(
            error,
            'Gagal memuat daftar unit kamar.',
          ),
        })
      }
      throw error
    }
  },

  addRoomUnit: async (roomId, payload) => {
    set({ isSaving: true })
    try {
      const created = await createAdminRoomUnit(roomId, payload)
      set((state) => ({
        roomUnitsByRoomId: {
          ...state.roomUnitsByRoomId,
          [roomId]: state.roomUnitsByRoomId[roomId]
            ? [...state.roomUnitsByRoomId[roomId], created]
            : [created],
        },
      }))
      await refreshRoomCatalogAndKpi(get().fetchRooms)
      return created
    } finally {
      set({ isSaving: false })
    }
  },

  editRoomUnit: async (roomId, unitId, payload) => {
    set({ isSaving: true })
    try {
      const updated = await updateAdminRoomUnit(roomId, unitId, payload)
      set((state) => {
        const existing = state.roomUnitsByRoomId[roomId]
        if (!existing) return state
        return {
          roomUnitsByRoomId: {
            ...state.roomUnitsByRoomId,
            [roomId]: existing.map((u) => (u.id === updated.id ? updated : u)),
          },
        }
      })
      await refreshRoomCatalogAndKpi(get().fetchRooms)
      return updated
    } finally {
      set({ isSaving: false })
    }
  },

  removeRoomUnit: async (roomId, unitId) => {
    set({ isSaving: true })
    try {
      await deleteAdminRoomUnit(roomId, unitId)
      set((state) => {
        const existing = state.roomUnitsByRoomId[roomId]
        if (!existing) return state
        return {
          roomUnitsByRoomId: {
            ...state.roomUnitsByRoomId,
            [roomId]: existing.filter((u) => u.id !== unitId),
          },
        }
      })
      await refreshRoomCatalogAndKpi(get().fetchRooms)
    } finally {
      set({ isSaving: false })
    }
  },

  addAddon: async (payload) => {
    set({ isSaving: true })
    try {
      const created = await createAdminAddon(payload)
      await Promise.all([
        get().fetchAddons({ force: true }),
        useRoomStore.getState().fetchAddons(true),
      ])
      return created
    } finally {
      set({ isSaving: false })
    }
  },

  editAddon: async (addonId, payload) => {
    set({ isSaving: true })
    try {
      const updated = await updateAdminAddon(addonId, payload)
      await Promise.all([
        get().fetchAddons({ force: true }),
        useRoomStore.getState().fetchAddons(true),
      ])
      return updated
    } finally {
      set({ isSaving: false })
    }
  },

  removeAddon: async (addonId) => {
    set({ isSaving: true })
    try {
      await deleteAdminAddon(addonId)
      await Promise.all([
        get().fetchAddons({ force: true }),
        useRoomStore.getState().fetchAddons(true),
      ])
    } finally {
      set({ isSaving: false })
    }
  },
}))
