import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { axiosClient } from '../src/api/axiosClient.ts'
import {
  applyUploadedKeysToItem,
  formatMasterErrorMessage,
  RoomMediaPartialSaveError,
  useAdminMasterStore,
} from '../src/stores/admin/useAdminMasterStore.ts'
import {
  formatOperationsErrorMessage,
  useAdminOperationsStore,
} from '../src/stores/admin/useAdminOperationsStore.ts'
import {
  formatWhatsappErrorMessage,
  useAdminWhatsappStore,
} from '../src/stores/admin/useAdminWhatsappStore.ts'
import { useBookingStore } from '../src/stores/useBookingStore.ts'
import { useCalculatorStore } from '../src/stores/useCalculatorStore.ts'
import {
  DEFAULT_RECOMMENDATION_PROFILE,
  useRecommendationStore,
} from '../src/stores/useRecommendationStore.ts'
import { useRoomStore } from '../src/stores/useRoomStore.ts'
import { useTrackingStore } from '../src/stores/useTrackingStore.ts'
import {
  createSessionId,
  formatChatErrorMessage,
} from '../src/stores/useChatStore.ts'
import type {
  AdminKpiData,
  RoomFormSubmitData,
  RoomMediaDraftItem,
} from '../src/types/admin.ts'
import { ApiRequestError } from '../src/types/api.ts'
import type { RoomDetail } from '../src/types/room.ts'
import type { ConvertedWebpResult } from '../src/utils/image/index.ts'

const originalAdapter = axiosClient.defaults.adapter
const originalFetch = globalThis.fetch

function makeOkResponse<T>(
  config: InternalAxiosRequestConfig,
  data: T,
): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config,
  }
}

function makeRoomDetail(overrides: Partial<RoomDetail> = {}): RoomDetail {
  return {
    id: 'room-1',
    name: 'Kamar Deluxe',
    description: 'Kamar nyaman dengan AC',
    monthly_price: 1_500_000,
    total_units: 6,
    available_stock: 4,
    soft_held_units: 1,
    facilities: ['AC', 'WiFi'],
    thumbnail_key: null,
    gallery_keys: [],
    ...overrides,
  }
}

const emptyKpi: AdminKpiData = {
  total_rooms: 1,
  occupied_rooms: 2,
  available_rooms: 4,
  occupancy_rate_percentage: 33.3,
  pending_bookings_count: 0,
  open_tickets_count: 0,
  positive_sentiment_percentage: 100,
}

function makeConvertedWebp(name: string): ConvertedWebpResult {
  return {
    file: new File(['webp-data'], name, { type: 'image/webp' }),
    previewUrl: `blob:http://localhost/${name}`,
    originalSizeBytes: 4000,
    convertedSizeBytes: 1200,
    width: 1200,
    height: 900,
  }
}

function parseJsonBody(raw: unknown): Record<string, unknown> {
  if (typeof raw === 'string') {
    return JSON.parse(raw) as Record<string, unknown>
  }
  if (raw && typeof raw === 'object') {
    return raw as Record<string, unknown>
  }
  return {}
}

beforeEach(() => {
  useAdminMasterStore.setState({
    rooms: [],
    addons: [],
    roomUnitsByRoomId: {},
    loadingUnitsRoomId: null,
    unitsError: null,
    isLoadingRooms: false,
    isLoadingAddons: false,
    isSubmitting: false,
    error: null,
  })
  useRoomStore.setState({
    rooms: [],
    detailRoomId: null,
    detailRoom: null,
    detailUnits: null,
    isLoadingDetail: false,
    detailError: null,
    comparison: null,
    isLoadingComparison: false,
    comparisonError: null,
    selectedRoomDetail: null,
  })
  useBookingStore.setState({
    detailRoomId: null,
    isBookingOpen: false,
    bookingSessionKey: 0,
    bookingDefaults: {},
    roomUnitsByRoomId: {},
    loadingUnitsRoomId: null,
    unitsError: null,
    isSubmitting: false,
    submitError: null,
    createdBooking: null,
  })
  useCalculatorStore.setState({
    durationMonths: 3,
    selectedAddonIds: [],
    selectedDailyAddons: [],
    calcResult: null,
    calcError: null,
    isCalculating: false,
  })
  useRecommendationStore.setState({
    lastSubmittedProfile: DEFAULT_RECOMMENDATION_PROFILE,
    recommendation: null,
    recError: null,
    isLoadingRec: false,
  })
  useTrackingStore.setState({
    trackedBooking: null,
    isLoadingTracking: false,
    trackingError: null,
    submittedReviewMessages: {},
    isSubmittingReview: false,
    reviewError: null,
  })
  useAdminOperationsStore.setState({
    kpi: null,
    forecast: null,
    forecastMonthsAhead: 3,
    isLoadingForecast: false,
    forecastError: null,
    reviewsData: null,
    isLoadingReviews: false,
    isBackfillingReviews: false,
    reviewsError: null,
  })
  useAdminWhatsappStore.setState({
    session: null,
    qrData: null,
    isLoadingSession: false,
    isPreparingSession: false,
    isLoadingQr: false,
    errorMessage: null,
  })
})

afterEach(() => {
  axiosClient.defaults.adapter = originalAdapter
  globalThis.fetch = originalFetch
})

describe('useAdminMasterStore helpers & saveRoomWithMedia', () => {
  test('formatMasterErrorMessage memetakan status error API ke pesan ramah pengguna', () => {
    expect(
      formatMasterErrorMessage(
        new ApiRequestError('Forbidden', 403),
        'Fallback',
      ),
    ).toBe('Anda tidak memiliki izin akses untuk memuat data ini.')

    expect(
      formatMasterErrorMessage(
        new ApiRequestError('Conflict', 409, 'CONFLICT'),
        'Fallback',
      ),
    ).toBe('Conflict')

    expect(
      formatMasterErrorMessage(
        new ApiRequestError('Invalid', 400, 'VALIDATION_ERROR', [
          { field: 'name', issue: 'Nama kamar wajib diisi.' },
        ]),
        'Fallback',
      ),
    ).toBe('Nama kamar wajib diisi.')

    expect(
      formatMasterErrorMessage(new ApiRequestError('Crash', 500), 'Fallback'),
    ).toBe('Fallback')

    expect(
      formatMasterErrorMessage(new Error('Network down'), 'Fallback'),
    ).toBe('Network down')

    expect(formatMasterErrorMessage('unknown', 'Fallback')).toBe('Fallback')
  })

  test('applyUploadedKeysToItem memperbarui draft yang berhasil upload dan mempertahankan item yang belum/tidak diubah', () => {
    const uploadedKeys = new Map<string, string>([
      ['draft-thumb', 'rooms/r1/thumb.webp'],
    ])

    const existingItem: RoomMediaDraftItem = {
      id: 'rooms/r1/existing.webp',
      key: 'rooms/r1/existing.webp',
    }
    expect(applyUploadedKeysToItem(existingItem, uploadedKeys)).toBe(
      existingItem,
    )

    const uploadedThumb: RoomMediaDraftItem = {
      id: 'draft-thumb',
      pendingWebp: makeConvertedWebp('thumb.webp'),
    }
    expect(applyUploadedKeysToItem(uploadedThumb, uploadedKeys)).toEqual({
      id: 'rooms/r1/thumb.webp',
      key: 'rooms/r1/thumb.webp',
    })

    const untouchedGallery: RoomMediaDraftItem = {
      id: 'draft-gallery',
      pendingWebp: makeConvertedWebp('gallery.webp'),
    }
    expect(applyUploadedKeysToItem(untouchedGallery, uploadedKeys)).toBe(
      untouchedGallery,
    )
  })

  test('saveRoomWithMedia membuat kamar baru terlebih dahulu sebelum presign dengan room_id lalu PATCH kunci media', async () => {
    const callSequence: string[] = []
    const presignPayloads: Array<Record<string, unknown>> = []
    let createdPayload: Record<string, unknown> = {}
    let patchedPayload: Record<string, unknown> = {}
    let presignCounter = 0

    const createdRoom = makeRoomDetail({ id: 'room-new-101' })
    const finalRoom = makeRoomDetail({
      id: 'room-new-101',
      thumbnail_key: 'rooms/room-new-101/img-1.webp',
      gallery_keys: ['rooms/room-new-101/img-2.webp'],
    })

    const mockAdapter: AxiosAdapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      callSequence.push(`${method}:${url}`)

      if (method === 'POST' && url === '/admin/rooms') {
        createdPayload = parseJsonBody(config.data)
        return makeOkResponse(config, {
          success: true,
          message: 'Created',
          data: createdRoom,
        })
      }
      if (method === 'POST' && url === '/admin/rooms/images/presign') {
        presignPayloads.push(parseJsonBody(config.data))
        presignCounter += 1
        const key = `rooms/room-new-101/img-${presignCounter}.webp`
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            key,
            upload_url: `https://s3.local/${key}`,
            expires_in: 900,
          },
        })
      }
      if (method === 'PATCH' && url === '/admin/rooms/room-new-101') {
        patchedPayload = parseJsonBody(config.data)
        return makeOkResponse(config, {
          success: true,
          message: 'Updated',
          data: finalRoom,
        })
      }
      if (method === 'GET' && url === '/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: [finalRoom],
        })
      }
      if (method === 'GET' && url === '/rooms/room-new-101') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: finalRoom,
        })
      }
      if (method === 'GET' && url === '/admin/analytics/kpi') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: emptyKpi,
        })
      }

      throw new Error(`Unexpected request: ${method} ${url}`)
    }

    axiosClient.defaults.adapter = mockAdapter
    globalThis.fetch = Object.assign(
      async (input: string | URL | Request, init?: RequestInit) => {
        callSequence.push(`${init?.method ?? 'GET'}:${String(input)}`)
        return new Response(null, { status: 200 })
      },
      { preconnect: originalFetch.preconnect },
    )

    const progressMessages: string[] = []
    const formData: RoomFormSubmitData = {
      roomPayload: {
        name: 'Kamar Deluxe',
        description: 'Kamar nyaman dengan AC',
        monthly_price: 1_500_000,
        facilities: ['AC', 'WiFi'],
      },
      thumbnailItem: {
        id: 'thumb-draft',
        pendingWebp: makeConvertedWebp('thumb.webp'),
      },
      galleryItems: [
        {
          id: 'gal-draft',
          pendingWebp: makeConvertedWebp('gal.webp'),
        },
      ],
      onProgress: (msg) => progressMessages.push(msg),
    }

    const result = await useAdminMasterStore
      .getState()
      .saveRoomWithMedia(null, formData)

    expect(result).toEqual(finalRoom)
    expect(createdPayload.thumbnail_key).toBeNull()
    expect(createdPayload.gallery_keys).toEqual([])
    expect(presignPayloads).toEqual([
      { room_id: 'room-new-101' },
      { room_id: 'room-new-101' },
    ])
    expect(patchedPayload).toEqual({
      thumbnail_key: 'rooms/room-new-101/img-1.webp',
      gallery_keys: ['rooms/room-new-101/img-2.webp'],
    })

    const createIdx = callSequence.indexOf('POST:/admin/rooms')
    const firstPresignIdx = callSequence.indexOf(
      'POST:/admin/rooms/images/presign',
    )
    const firstPutIdx = callSequence.findIndex((entry) =>
      entry.startsWith('PUT:https://s3.local/'),
    )
    const patchIdx = callSequence.indexOf('PATCH:/admin/rooms/room-new-101')

    expect(createIdx).toBe(0)
    expect(firstPresignIdx).toBeGreaterThan(createIdx)
    expect(firstPutIdx).toBeGreaterThan(firstPresignIdx)
    expect(patchIdx).toBeGreaterThan(firstPutIdx)
    expect(progressMessages.length).toBeGreaterThan(0)
  })

  test('saveRoomWithMedia pada kamar baru tanpa gambar tidak memanggil presign ataupun PATCH tambahan', async () => {
    const callSequence: string[] = []
    const createdRoom = makeRoomDetail({ id: 'room-no-media' })

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      callSequence.push(`${method}:${url}`)

      if (method === 'POST' && url === '/admin/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'Created',
          data: createdRoom,
        })
      }
      if (method === 'GET' && url === '/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: [createdRoom],
        })
      }
      if (method === 'GET' && url === '/rooms/room-no-media') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: createdRoom,
        })
      }
      if (method === 'GET' && url === '/admin/analytics/kpi') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: emptyKpi,
        })
      }
      throw new Error(`Unexpected request: ${method} ${url}`)
    }

    const result = await useAdminMasterStore.getState().saveRoomWithMedia(null, {
      roomPayload: {
        name: 'Kamar Ekonomis',
        description: null,
        monthly_price: 900_000,
        facilities: ['Kasur'],
      },
      thumbnailItem: null,
      galleryItems: [],
    })

    expect(result).toEqual(createdRoom)
    expect(callSequence).not.toContain('POST:/admin/rooms/images/presign')
    expect(callSequence).not.toContain('PATCH:/admin/rooms/room-no-media')
  })

  test('saveRoomWithMedia pada mode edit mempertahankan gambar lama dan hanya mengunggah draft baru', async () => {
    let postRoomCalled = false
    let presignPayload: Record<string, unknown> = {}
    let patchPayload: Record<string, unknown> = {}

    const updatedRoom = makeRoomDetail({
      id: 'room-edit-5',
      thumbnail_key: 'rooms/room-edit-5/existing-thumb.webp',
      gallery_keys: ['rooms/room-edit-5/new-gal.webp'],
    })

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''

      if (method === 'POST' && url === '/admin/rooms') {
        postRoomCalled = true
        return makeOkResponse(config, { success: true, message: 'OK', data: updatedRoom })
      }
      if (method === 'POST' && url === '/admin/rooms/images/presign') {
        presignPayload = parseJsonBody(config.data)
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            key: 'rooms/room-edit-5/new-gal.webp',
            upload_url: 'https://s3.local/room-edit-5/new-gal.webp',
            expires_in: 900,
          },
        })
      }
      if (method === 'PATCH' && url === '/admin/rooms/room-edit-5') {
        patchPayload = parseJsonBody(config.data)
        return makeOkResponse(config, {
          success: true,
          message: 'Updated',
          data: updatedRoom,
        })
      }
      if (method === 'GET' && url === '/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: [updatedRoom],
        })
      }
      if (method === 'GET' && url === '/rooms/room-edit-5') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: updatedRoom,
        })
      }
      if (method === 'GET' && url === '/admin/analytics/kpi') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: emptyKpi,
        })
      }
      throw new Error(`Unexpected request: ${method} ${url}`)
    }

    globalThis.fetch = Object.assign(
      async () => new Response(null, { status: 200 }),
      { preconnect: originalFetch.preconnect },
    )

    const result = await useAdminMasterStore
      .getState()
      .saveRoomWithMedia('room-edit-5', {
        roomPayload: {
          name: 'Kamar Deluxe Updated',
          description: 'Direnovasi',
          monthly_price: 1_650_000,
          facilities: ['AC', 'WiFi'],
        },
        thumbnailItem: {
          id: 'rooms/room-edit-5/existing-thumb.webp',
          key: 'rooms/room-edit-5/existing-thumb.webp',
        },
        galleryItems: [
          {
            id: 'gal-new',
            pendingWebp: makeConvertedWebp('new-gal.webp'),
          },
        ],
      })

    expect(postRoomCalled).toBe(false)
    expect(presignPayload).toEqual({ room_id: 'room-edit-5' })
    expect(patchPayload).toEqual({
      name: 'Kamar Deluxe Updated',
      description: 'Direnovasi',
      monthly_price: 1_650_000,
      facilities: ['AC', 'WiFi'],
      thumbnail_key: 'rooms/room-edit-5/existing-thumb.webp',
      gallery_keys: ['rooms/room-edit-5/new-gal.webp'],
    })
    expect(result).toEqual(updatedRoom)
  })

  test('saveRoomWithMedia melemparkan RoomMediaPartialSaveError dan menyimpan kunci parsial ketika upload sebagian gagal', async () => {
    let bestEffortPatchPayload: Record<string, unknown> = {}
    let presignCount = 0

    const createdRoom = makeRoomDetail({ id: 'room-partial-9' })
    const partiallySavedRoom = makeRoomDetail({
      id: 'room-partial-9',
      thumbnail_key: 'rooms/room-partial-9/thumb.webp',
      gallery_keys: [],
    })

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''

      if (method === 'POST' && url === '/admin/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'Created',
          data: createdRoom,
        })
      }
      if (method === 'POST' && url === '/admin/rooms/images/presign') {
        presignCount += 1
        const name = presignCount === 1 ? 'thumb.webp' : 'gal-fail.webp'
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            key: `rooms/room-partial-9/${name}`,
            upload_url: `https://s3.local/${name}`,
            expires_in: 900,
          },
        })
      }
      if (method === 'PATCH' && url === '/admin/rooms/room-partial-9') {
        bestEffortPatchPayload = parseJsonBody(config.data)
        return makeOkResponse(config, {
          success: true,
          message: 'Patched',
          data: partiallySavedRoom,
        })
      }
      if (method === 'GET' && url === '/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: [partiallySavedRoom],
        })
      }
      if (method === 'GET' && url === '/rooms/room-partial-9') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: partiallySavedRoom,
        })
      }
      if (method === 'GET' && url === '/admin/analytics/kpi') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: emptyKpi,
        })
      }
      throw new Error(`Unexpected request: ${method} ${url}`)
    }

    globalThis.fetch = Object.assign(
      async (input: string | URL | Request) => {
        if (String(input).includes('gal-fail.webp')) {
          return new Response('Access Denied', { status: 403 })
        }
        return new Response(null, { status: 200 })
      },
      { preconnect: originalFetch.preconnect },
    )

    const failedGalleryDraft: RoomMediaDraftItem = {
      id: 'gal-fail-draft',
      pendingWebp: makeConvertedWebp('gal-fail.webp'),
    }

    let caughtError: unknown = null
    try {
      await useAdminMasterStore.getState().saveRoomWithMedia(null, {
        roomPayload: {
          name: 'Kamar Deluxe',
          description: 'Kamar nyaman dengan AC',
          monthly_price: 1_500_000,
          facilities: ['AC', 'WiFi'],
        },
        thumbnailItem: {
          id: 'thumb-ok-draft',
          pendingWebp: makeConvertedWebp('thumb.webp'),
        },
        galleryItems: [failedGalleryDraft],
      })
    } catch (error) {
      caughtError = error
    }

    expect(caughtError).toBeInstanceOf(RoomMediaPartialSaveError)
    const partialError = caughtError as RoomMediaPartialSaveError
    expect(partialError.name).toBe('RoomMediaPartialSaveError')
    expect(bestEffortPatchPayload).toEqual({
      thumbnail_key: 'rooms/room-partial-9/thumb.webp',
      gallery_keys: [],
    })
    expect(partialError.persistedRoom).toEqual(partiallySavedRoom)
    expect(partialError.thumbnailItem).toEqual({
      id: 'rooms/room-partial-9/thumb.webp',
      key: 'rooms/room-partial-9/thumb.webp',
    })
    expect(partialError.galleryItems).toHaveLength(1)
    expect(partialError.galleryItems[0]?.pendingWebp).toBeDefined()
  })

  test('addRoomUnit, editRoomUnit, dan removeRoomUnit menyegarkan katalog kamar dan KPI', async () => {
    const calledEndpoints: string[] = []
    const roomAfterUnitChange = makeRoomDetail({
      id: 'room-1',
      total_units: 7,
      available_stock: 5,
    })

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      calledEndpoints.push(`${method}:${url}`)

      if (method === 'POST' && url === '/admin/rooms/room-1/units') {
        return makeOkResponse(config, {
          success: true,
          message: 'Created',
          data: {
            id: 'unit-7',
            code: 'D007',
            status: 'ACTIVE',
            availability: 'available',
            current_booking_code: null,
          },
        })
      }
      if (method === 'PATCH' && url === '/admin/rooms/room-1/units/unit-7') {
        return makeOkResponse(config, {
          success: true,
          message: 'Updated',
          data: {
            id: 'unit-7',
            code: 'D007',
            status: 'INACTIVE',
            availability: 'available',
            current_booking_code: null,
          },
        })
      }
      if (method === 'DELETE' && url === '/admin/rooms/room-1/units/unit-7') {
        return makeOkResponse(config, {
          success: true,
          message: 'Deleted',
          data: null,
        })
      }
      if (method === 'GET' && url === '/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: [roomAfterUnitChange],
        })
      }
      if (method === 'GET' && url === '/rooms/room-1') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: roomAfterUnitChange,
        })
      }
      if (method === 'GET' && url === '/admin/analytics/kpi') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: emptyKpi,
        })
      }
      throw new Error(`Unexpected request: ${method} ${url}`)
    }

    const store = useAdminMasterStore.getState()
    const created = await store.addRoomUnit('room-1', { code: 'D007' })
    expect(created.id).toBe('unit-7')

    const updated = await store.editRoomUnit('room-1', 'unit-7', {
      status: 'INACTIVE',
    })
    expect(updated.status).toBe('INACTIVE')

    await store.removeRoomUnit('room-1', 'unit-7')

    expect(calledEndpoints).toContain('POST:/admin/rooms/room-1/units')
    expect(calledEndpoints).toContain('PATCH:/admin/rooms/room-1/units/unit-7')
    expect(calledEndpoints).toContain('DELETE:/admin/rooms/room-1/units/unit-7')
    expect(
      calledEndpoints.filter((entry) => entry === 'GET:/admin/analytics/kpi')
        .length,
    ).toBe(3)
    expect(useAdminMasterStore.getState().isSaving).toBe(false)
  })
})

describe('useChatStore helpers', () => {
  test('createSessionId membuat ID sesi unik berformat sess_web_<uuid-v4>', () => {
    const id1 = createSessionId()
    const id2 = createSessionId()
    const pattern =
      /^sess_web_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

    expect(id1).toMatch(pattern)
    expect(id2).toMatch(pattern)
    expect(id1).not.toBe(id2)
  })

  test('formatChatErrorMessage memetakan status 404, 502, 429, 400 validation detail, dan 500+', () => {
    const notFoundMsg = formatChatErrorMessage(
      new ApiRequestError('Not found', 404, 'RESOURCE_NOT_FOUND'),
    )
    const dsUnavailableMsg = formatChatErrorMessage(
      new ApiRequestError('AI service is unavailable', 502, 'DS_SERVICE_UNAVAILABLE'),
    )
    const rateLimitMsg = formatChatErrorMessage(
      new ApiRequestError('Too many', 429, 'RATE_LIMIT_EXCEEDED'),
    )
    const validationMsg = formatChatErrorMessage(
      new ApiRequestError('Bad request', 400, 'VALIDATION_ERROR', [
        { field: 'message', issue: 'Pesan terlalu panjang.' },
      ]),
    )
    const serverMsg = formatChatErrorMessage(
      new ApiRequestError('Internal error', 503),
    )
    const genericMsg = formatChatErrorMessage(new Error('Koneksi terputus'))

    expect(notFoundMsg).toContain('belum aktif di server')
    expect(dsUnavailableMsg).toContain('tidak dapat dihubungi sementara')
    expect(rateLimitMsg).toContain('terlalu banyak pesan')
    expect(notFoundMsg).not.toBe(rateLimitMsg)
    expect(validationMsg).toBe('Pesan terlalu panjang.')
    expect(serverMsg).toContain('mengalami gangguan sementara')
    expect(genericMsg).toBe(
      'Maaf, asisten sedang sibuk. Anda juga dapat langsung menghubungi Admin via WhatsApp.',
    )
  })
})

describe('useAdminOperationsStore review backfill', () => {
  test('backfillReviewsSentiment memicu endpoint backfill dan menyegarkan reviews + KPI saat ada pembaruan', async () => {
    const called: string[] = []

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      called.push(`${method}:${url}`)

      if (method === 'POST' && url === '/admin/reviews/backfill-sentiment') {
        return makeOkResponse(config, {
          success: true,
          message: 'Backfill sentimen ulasan selesai',
          data: { processed: 2, updated: 2, failed: 0 },
        })
      }
      if (method === 'GET' && url === '/admin/reviews') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            summary: {
              total_reviews: 2,
              positive_count: 2,
              negative_count: 0,
              positive_percentage: 100,
            },
            items: [],
          },
        })
      }
      if (method === 'GET' && url === '/admin/analytics/kpi') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: emptyKpi,
        })
      }
      throw new Error(`Unexpected call: ${method} ${url}`)
    }

    const result = await useAdminOperationsStore
      .getState()
      .backfillReviewsSentiment()

    expect(result).toEqual({ processed: 2, updated: 2, failed: 0 })
    expect(called).toEqual([
      'POST:/admin/reviews/backfill-sentiment',
      'GET:/admin/reviews',
      'GET:/admin/analytics/kpi',
    ])
    expect(useAdminOperationsStore.getState().isBackfillingReviews).toBe(false)
    expect(useAdminOperationsStore.getState().reviewsData?.summary.total_reviews).toBe(2)
  })
})

describe('useRoomStore, useBookingStore, useCalculatorStore, useTrackingStore, & admin unit cache', () => {
  test('useRoomStore memuat detail kamar beserta unit dan matriks perbandingan kamar', async () => {
    const sampleDetail = makeRoomDetail({ id: 'rm-1', name: 'Deluxe' })

    axiosClient.defaults.adapter = async (config) => {
      const url = config.url ?? ''
      if (url === '/rooms/rm-1') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: sampleDetail,
        })
      }
      if (url === '/rooms/rm-1/units') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            room_id: 'rm-1',
            units: [{ id: 'u1', code: 'D01', availability: 'available' }],
          },
        })
      }
      if (url === '/rooms/compare') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            compared_count: 2,
            all_features: ['AC'],
            rooms: [
              {
                id: 'rm-1',
                name: 'Deluxe',
                monthly_price: 1_250_000,
                available_stock: 4,
                feature_matrix: { AC: true },
              },
              {
                id: 'rm-2',
                name: 'Ekonomi',
                monthly_price: 750_000,
                available_stock: 2,
                feature_matrix: { AC: false },
              },
            ],
          },
        })
      }
      throw new Error(`Unexpected call: ${url}`)
    }

    await useRoomStore.getState().fetchRoomDetailModal('rm-1')
    expect(useRoomStore.getState().detailRoom).toEqual(sampleDetail)
    expect(useRoomStore.getState().detailUnits).toEqual([
      { id: 'u1', code: 'D01', availability: 'available' },
    ])

    await useRoomStore.getState().fetchRoomComparison(['rm-1', 'rm-2'])
    expect(useRoomStore.getState().comparison?.compared_count).toBe(2)
  })

  test('useBookingStore memuat unit publik dan submitBooking menyegarkan katalog kamar', async () => {
    const called: string[] = []
    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      called.push(`${method}:${url}`)

      if (method === 'GET' && url === '/rooms/rm-1/units') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            room_id: 'rm-1',
            units: [{ id: 'u1', code: 'D01', availability: 'available' }],
          },
        })
      }
      if (method === 'POST' && url === '/bookings') {
        return makeOkResponse(config, {
          success: true,
          message: 'Created',
          data: {
            booking_id: 'b-1',
            booking_code: 'KRT-20261214-100',
            status: 'PENDING_SOFT_HOLD',
            room_name: 'Deluxe',
            unit_code: 'D01',
            duration_months: 3,
            total_estimated_cost: 3_750_000,
            soft_hold_expires_at: '2026-12-14T18:00:00Z',
            whatsapp_confirm_url: 'https://wa.me/62811111',
          },
        })
      }
      if (method === 'GET' && url === '/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: [makeRoomDetail({ id: 'rm-1', available_stock: 3 })],
        })
      }
      throw new Error(`Unexpected call: ${method} ${url}`)
    }

    await useBookingStore.getState().fetchBookingRoomUnits('rm-1')
    expect(useBookingStore.getState().roomUnitsByRoomId['rm-1']).toHaveLength(1)

    const created = await useBookingStore.getState().submitBooking({
      room_id: 'rm-1',
      unit_id: 'u1',
      customer_name: 'Budi',
      customer_phone: '08123456789',
      occupation: 'Karyawan',
      check_in_date: '2026-12-20',
      duration_months: 3,
      addon_ids: [],
      daily_addons: [],
    })

    expect(created.booking_code).toBe('KRT-20261214-100')
    expect(useBookingStore.getState().createdBooking?.booking_code).toBe(
      'KRT-20261214-100',
    )
    expect(called).toEqual([
      'GET:/rooms/rm-1/units',
      'POST:/bookings',
      'GET:/rooms',
    ])
  })

  test('useCalculatorStore menghitung estimasi biaya dan useRecommendationStore menyimpan rekomendasi AI secara terpisah', async () => {
    axiosClient.defaults.adapter = async (config) => {
      const url = config.url ?? ''
      if (url === '/rooms/calculate') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            room: { id: 'rm-1', name: 'Deluxe', monthly_price: 1_250_000 },
            addons: [],
            daily_addons: [],
            duration_months: 3,
            monthly_subtotal: 3_750_000,
            daily_addons_subtotal: 0,
            grand_total: 3_750_000,
            breakdown: [{ label: 'Sewa Kamar (3 bulan)', amount: 3_750_000 }],
          },
        })
      }
      if (url === '/recommendations') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            recommendations: [],
            warnings: ['Peringatan uji'],
          },
        })
      }
      throw new Error(`Unexpected call: ${url}`)
    }

    useCalculatorStore.getState().toggleAddon('addon-1')
    expect(useCalculatorStore.getState().selectedAddonIds).toEqual(['addon-1'])

    await useCalculatorStore.getState().calculateEstimate({
      room_id: 'rm-1',
      duration_months: 3,
      addon_ids: [],
      daily_addons: [],
    })
    expect(useCalculatorStore.getState().calcResult?.grand_total).toBe(3_750_000)

    await useRecommendationStore
      .getState()
      .fetchRecommendation(DEFAULT_RECOMMENDATION_PROFILE)
    expect(useRecommendationStore.getState().recommendation?.warnings).toEqual([
      'Peringatan uji',
    ])
  })

  test('useTrackingStore melacak booking dan menyinkronkan status ulasan setelah submitPostStayReview', async () => {
    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      if (method === 'GET' && url === '/bookings/KRT-DONE-1') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            booking_code: 'KRT-DONE-1',
            status: 'COMPLETED',
            room_name: 'Deluxe',
            customer_name: 'Sari',
            check_in_date: '2026-11-01',
            duration_months: 1,
            total_estimated_cost: 1_250_000,
            can_submit_review: true,
          },
        })
      }
      if (method === 'POST' && url === '/reviews') {
        return makeOkResponse(config, {
          success: true,
          message: 'Ulasan tercatat.',
          data: null,
        })
      }
      throw new Error(`Unexpected call: ${method} ${url}`)
    }

    await useTrackingStore.getState().fetchTrackedBooking('krt-done-1')
    expect(useTrackingStore.getState().trackedBooking?.can_submit_review).toBe(true)

    const msg = await useTrackingStore.getState().submitPostStayReview({
      booking_code: 'krt-done-1',
      rating: 5,
      comment: 'Bersih dan nyaman sekali.',
    })

    expect(msg).toBe('Ulasan tercatat.')
    expect(useTrackingStore.getState().trackedBooking?.can_submit_review).toBe(false)
    expect(useTrackingStore.getState().submittedReviewMessages['KRT-DONE-1']).toBe(
      'Ulasan tercatat.',
    )
  })

  test('useAdminMasterStore menyinkronkan roomUnitsByRoomId saat fetch, add, edit, dan remove unit', async () => {
    const unit1 = {
      id: 'u1',
      code: 'D01',
      status: 'ACTIVE' as const,
      availability: 'available' as const,
      current_booking_code: null,
    }
    const unit2 = {
      id: 'u2',
      code: 'D02',
      status: 'ACTIVE' as const,
      availability: 'available' as const,
      current_booking_code: null,
    }

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      if (method === 'GET' && url === '/admin/rooms/room-1/units') {
        return makeOkResponse(config, { success: true, message: 'OK', data: [unit1] })
      }
      if (method === 'POST' && url === '/admin/rooms/room-1/units') {
        return makeOkResponse(config, { success: true, message: 'OK', data: unit2 })
      }
      if (method === 'PATCH' && url === '/admin/rooms/room-1/units/u2') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: { ...unit2, code: 'D02-EDIT' },
        })
      }
      if (method === 'DELETE' && url === '/admin/rooms/room-1/units/u2') {
        return makeOkResponse(config, { success: true, message: 'OK', data: null })
      }
      if (method === 'GET' && url === '/rooms') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: [makeRoomDetail({ id: 'room-1' })],
        })
      }
      if (method === 'GET' && url === '/rooms/room-1') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: makeRoomDetail({ id: 'room-1' }),
        })
      }
      if (method === 'GET' && url === '/admin/analytics/kpi') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: emptyKpi,
        })
      }
      throw new Error(`Unexpected call: ${method} ${url}`)
    }

    await useAdminMasterStore.getState().fetchRoomUnits('room-1')
    expect(useAdminMasterStore.getState().roomUnitsByRoomId['room-1']).toEqual([unit1])

    await useAdminMasterStore.getState().addRoomUnit('room-1', { code: 'D02' })
    expect(useAdminMasterStore.getState().roomUnitsByRoomId['room-1']).toHaveLength(2)

    await useAdminMasterStore
      .getState()
      .editRoomUnit('room-1', 'u2', { code: 'D02-EDIT' })
    expect(
      useAdminMasterStore.getState().roomUnitsByRoomId['room-1']?.[1]?.code,
    ).toBe('D02-EDIT')

    await useAdminMasterStore.getState().removeRoomUnit('room-1', 'u2')
    expect(useAdminMasterStore.getState().roomUnitsByRoomId['room-1']).toEqual([unit1])
  })
})

describe('useAdminOperationsStore forecast & useAdminWhatsappStore', () => {
  test('fetchForecast menyimpan total_rooms dan warnings serta memetakan error 503', async () => {
    axiosClient.defaults.adapter = async (config) =>
      makeOkResponse(config, {
        success: true,
        message: 'OK',
        data: {
          total_rooms: 46,
          historical: [{ month: '2026-11', occupancy_rate: 87.0 }],
          forecast: [
            {
              month: '2026-12',
              predicted_occupancy_rate: 74.6,
              lower_bound: 73.6,
              upper_bound: 75.7,
            },
          ],
          warnings: ['Model hanya meramal sampai 2027-05.'],
        },
      })

    await useAdminOperationsStore.getState().fetchForecast(3)
    const state = useAdminOperationsStore.getState()
    expect(state.forecast?.total_rooms).toBe(46)
    expect(state.forecast?.warnings).toEqual(['Model hanya meramal sampai 2027-05.'])
    expect(state.forecastMonthsAhead).toBe(3)

    const unavailableMsg = formatOperationsErrorMessage(
      new ApiRequestError('Service unavailable', 503, 'SERVICE_UNAVAILABLE'),
      'Not found',
      'Fallback',
    )
    expect(unavailableMsg).toContain('belum siap')
  })

  test('useAdminWhatsappStore mengelola fetchSession, prepareSession, fetchQr, dan error 503', async () => {
    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      if (method === 'GET' && url === '/admin/whatsapp/session') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: { name: 'admin-kos-rindang-session', status: 'NOT_CREATED' },
        })
      }
      if (method === 'POST' && url === '/admin/whatsapp/session') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: { name: 'admin-kos-rindang-session', status: 'SCAN_QR_CODE' },
        })
      }
      if (method === 'GET' && url === '/admin/whatsapp/qr') {
        return makeOkResponse(config, {
          success: true,
          message: 'OK',
          data: { status: 'SCAN_QR_CODE', qr: 'data:image/png;base64,ABC' },
        })
      }
      throw new Error(`Unexpected call: ${method} ${url}`)
    }

    const session = await useAdminWhatsappStore.getState().fetchSession()
    expect(session?.status).toBe('NOT_CREATED')

    const prepared = await useAdminWhatsappStore.getState().prepareSession()
    expect(prepared?.status).toBe('SCAN_QR_CODE')

    const qr = await useAdminWhatsappStore.getState().fetchQr()
    expect(qr?.qr).toBe('data:image/png;base64,ABC')
    expect(useAdminWhatsappStore.getState().errorMessage).toBeNull()

    const gatewayMsg = formatWhatsappErrorMessage(
      new ApiRequestError('WhatsApp gateway is unavailable', 503, 'SERVICE_UNAVAILABLE'),
    )
    expect(gatewayMsg).toContain('Layanan WhatsApp sedang bermasalah')
    expect(gatewayMsg).not.toContain('WAHA')
  })
})
