import { afterEach, describe, expect, test } from 'bun:test'
import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import {
  AI_CHAT_TIMEOUT_MS,
  axiosClient,
  setAdminUnauthorizedHandler,
} from '../src/api/axiosClient.ts'
import {
  createAdminRoomUnit,
  deleteAdminRoomUnit,
  getAdminRoomUnits,
  presignRoomImage,
  updateAdminRoomUnit,
  uploadConvertedWebpRoomImage,
  uploadFileToPresignedUrl,
} from '../src/services/admin/adminMasterService.ts'
import mockAdminTicketsData from '../src/mocks/admin/tickets.json'
import {
  getAdminKpi,
  getOccupancyForecast,
} from '../src/services/admin/adminAnalyticsService.ts'
import {
  BACKFILL_SENTIMENT_TIMEOUT_MS,
  backfillAdminReviewSentiment,
} from '../src/services/admin/adminReviewService.ts'
import {
  getAdminTickets,
  resolveAdminTicket,
} from '../src/services/admin/adminTicketService.ts'
import {
  ensureWhatsAppSession,
  getWhatsAppQr,
  getWhatsAppSession,
} from '../src/services/admin/adminWhatsappService.ts'
import { sendChatMessage } from '../src/services/chatService.ts'
import { createBooking, trackBooking } from '../src/services/bookingService.ts'
import { getRecommendations } from '../src/services/recommendationService.ts'
import { submitReview } from '../src/services/reviewService.ts'
import { getRoomUnits } from '../src/services/roomService.ts'
import type {
  AdminKpiData,
  AdminRoomUnit,
  AdminTicket,
  OccupancyForecastData,
} from '../src/types/admin.ts'
import { ApiRequestError } from '../src/types/api.ts'
import type {
  BookingTrackingData,
  CreateBookingResult,
} from '../src/types/booking.ts'
import type { ChatReplyData } from '../src/types/chat.ts'
import type { RecommendationResult } from '../src/types/recommendation.ts'
import type { ConvertedWebpResult } from '../src/utils/image/index.ts'

const originalAdapter = axiosClient.defaults.adapter
const originalFetch = globalThis.fetch

function buildOkResponse<T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200,
): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config,
  }
}

function buildAxiosHttpError(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
): AxiosError {
  return new AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_REQUEST',
    config,
    undefined,
    {
      data,
      status,
      statusText: 'Error',
      headers: new AxiosHeaders(),
      config,
    },
  )
}

function parseBody(rawData: unknown): Record<string, unknown> {
  if (typeof rawData === 'string') {
    return JSON.parse(rawData) as Record<string, unknown>
  }
  if (rawData && typeof rawData === 'object') {
    return rawData as Record<string, unknown>
  }
  return {}
}

afterEach(() => {
  axiosClient.defaults.adapter = originalAdapter
  globalThis.fetch = originalFetch
  setAdminUnauthorizedHandler(null)
})

describe('axiosClient interceptors', () => {
  test('mengubah error API standar menjadi ApiRequestError lengkap dengan code dan details', async () => {
    const mockAdapter: AxiosAdapter = async (config) => {
      throw buildAxiosHttpError(config, 422, {
        success: false,
        message: 'Validasi gagal',
        data: {
          code: 'VALIDATION_ERROR',
          details: [{ field: 'monthly_price', issue: 'Harga wajib positif' }],
        },
      })
    }
    axiosClient.defaults.adapter = mockAdapter

    let captured: unknown = null
    try {
      await axiosClient.get('/rooms')
    } catch (error) {
      captured = error
    }

    expect(captured).toBeInstanceOf(ApiRequestError)
    const apiError = captured as ApiRequestError
    expect(apiError.status).toBe(422)
    expect(apiError.code).toBe('VALIDATION_ERROR')
    expect(apiError.message).toBe('Validasi gagal')
    expect(apiError.details).toEqual([
      { field: 'monthly_price', issue: 'Harga wajib positif' },
    ])
  })

  test('mengubah error Better Auth dan timeout ECONNABORTED ke ApiRequestError yang tepat', async () => {
    const authAdapter: AxiosAdapter = async (config) => {
      throw buildAxiosHttpError(config, 401, {
        code: 'INVALID_EMAIL_OR_PASSWORD',
        message: 'Invalid email or password',
      })
    }
    axiosClient.defaults.adapter = authAdapter

    let authErr: unknown = null
    try {
      await axiosClient.post('/auth/sign-in/email', {})
    } catch (error) {
      authErr = error
    }

    expect(authErr).toBeInstanceOf(ApiRequestError)
    expect((authErr as ApiRequestError).status).toBe(401)
    expect((authErr as ApiRequestError).code).toBe('INVALID_EMAIL_OR_PASSWORD')
    expect((authErr as ApiRequestError).message).toBe(
      'Invalid email or password',
    )

    const timeoutAdapter: AxiosAdapter = async (config) => {
      throw new AxiosError('timeout of 10000ms exceeded', 'ECONNABORTED', config)
    }
    axiosClient.defaults.adapter = timeoutAdapter

    let timeoutErr: unknown = null
    try {
      await axiosClient.get('/rooms')
    } catch (error) {
      timeoutErr = error
    }

    expect(timeoutErr).toBeInstanceOf(ApiRequestError)
    expect((timeoutErr as ApiRequestError).message).toBe(
      'Permintaan melebihi batas waktu. Silakan coba lagi.',
    )
  })

  test('memicu handler unauthorized 401 hanya untuk endpoint admin', async () => {
    let adminUnauthorizedCalls = 0
    setAdminUnauthorizedHandler(() => {
      adminUnauthorizedCalls += 1
    })

    const mockAdapter: AxiosAdapter = async (config) => {
      throw buildAxiosHttpError(config, 401, { message: 'Unauthorized' })
    }
    axiosClient.defaults.adapter = mockAdapter

    await expect(axiosClient.get('/rooms')).rejects.toBeInstanceOf(
      ApiRequestError,
    )
    expect(adminUnauthorizedCalls).toBe(0)

    await expect(axiosClient.get('/admin/rooms')).rejects.toBeInstanceOf(
      ApiRequestError,
    )
    expect(adminUnauthorizedCalls).toBe(1)

    await expect(
      axiosClient.get('https://api.example.com/api/v1/admin/bookings'),
    ).rejects.toBeInstanceOf(ApiRequestError)
    expect(adminUnauthorizedCalls).toBe(2)
  })
})

describe('adminMasterService image upload pipeline', () => {
  test('presignRoomImage menolak room_id kosong sebelum memanggil HTTP', async () => {
    let adapterCalled = false
    axiosClient.defaults.adapter = async (config) => {
      adapterCalled = true
      return buildOkResponse(config, {})
    }

    let captured: unknown = null
    try {
      await presignRoomImage('   ')
    } catch (error) {
      captured = error
    }

    expect(adapterCalled).toBe(false)
    expect(captured).toBeInstanceOf(ApiRequestError)
    expect((captured as ApiRequestError).status).toBe(400)
    expect((captured as ApiRequestError).code).toBe(
      'ROOM_ID_REQUIRED_FOR_PRESIGN',
    )
  })

  test('presignRoomImage menormalkan uploadUrl camelCase dan memvalidasi respons tidak lengkap', async () => {
    let seenUrl = ''
    let seenBody: Record<string, unknown> = {}

    axiosClient.defaults.adapter = async (config) => {
      seenUrl = config.url ?? ''
      seenBody = parseBody(config.data)
      return buildOkResponse(config, {
        success: true,
        message: 'OK',
        data: {
          key: 'rooms/room-42/photo.webp',
          uploadUrl: 'https://s3.local/presigned-put',
        },
      })
    }

    const result = await presignRoomImage('  room-42  ')
    expect(seenUrl).toBe('/admin/rooms/images/presign')
    expect(seenBody).toEqual({ room_id: 'room-42' })
    expect(result).toEqual({
      key: 'rooms/room-42/photo.webp',
      upload_url: 'https://s3.local/presigned-put',
      expires_in: 900,
    })

    axiosClient.defaults.adapter = async (config) =>
      buildOkResponse(config, {
        success: true,
        message: 'OK',
        data: { key: '', upload_url: '' },
      })

    let invalidErr: unknown = null
    try {
      await presignRoomImage('room-42')
    } catch (error) {
      invalidErr = error
    }
    expect(invalidErr).toBeInstanceOf(ApiRequestError)
    expect((invalidErr as ApiRequestError).status).toBe(500)
    expect((invalidErr as ApiRequestError).code).toBe(
      'INVALID_PRESIGN_RESPONSE',
    )
  })

  test('uploadFileToPresignedUrl mengirim PUT image/webp dan memetakan error jaringan/HTTP', async () => {
    const webpFile = new File(['webp-bytes'], 'room.webp', {
      type: 'image/webp',
    })

    let capturedMethod = ''
    let capturedContentType: string | null = null
    let capturedBody: BodyInit | null | undefined = null

    globalThis.fetch = Object.assign(
      async (_input: string | URL | Request, init?: RequestInit) => {
        capturedMethod = init?.method ?? ''
        const headers = new Headers(init?.headers)
        capturedContentType = headers.get('Content-Type')
        capturedBody = init?.body
        return new Response(null, { status: 200 })
      },
      { preconnect: originalFetch.preconnect },
    )

    await uploadFileToPresignedUrl('https://s3.local/upload', webpFile)
    expect(capturedMethod).toBe('PUT')
    expect(capturedContentType).toBe('image/webp')
    expect(capturedBody).toBe(webpFile)

    globalThis.fetch = Object.assign(
      async () => {
        throw new TypeError('Failed to fetch')
      },
      { preconnect: originalFetch.preconnect },
    )
    let netErr: unknown = null
    try {
      await uploadFileToPresignedUrl('https://s3.local/upload', webpFile)
    } catch (error) {
      netErr = error
    }
    expect(netErr).toBeInstanceOf(ApiRequestError)
    expect((netErr as ApiRequestError).status).toBe(0)
    expect((netErr as ApiRequestError).code).toBe('IMAGE_UPLOAD_NETWORK_ERROR')

    globalThis.fetch = Object.assign(
      async () => new Response('Forbidden', { status: 403 }),
      { preconnect: originalFetch.preconnect },
    )
    let httpErr: unknown = null
    try {
      await uploadFileToPresignedUrl('https://s3.local/upload', webpFile)
    } catch (error) {
      httpErr = error
    }
    expect(httpErr).toBeInstanceOf(ApiRequestError)
    expect((httpErr as ApiRequestError).status).toBe(403)
    expect((httpErr as ApiRequestError).code).toBe('IMAGE_UPLOAD_FAILED')
  })

  test('uploadConvertedWebpRoomImage merangkai presign dan upload S3 dengan room_id wajib', async () => {
    const converted: ConvertedWebpResult = {
      file: new File(['webp'], 'main.webp', { type: 'image/webp' }),
      previewUrl: 'blob:http://localhost/preview',
      originalSizeBytes: 2048,
      convertedSizeBytes: 512,
      width: 800,
      height: 600,
    }

    await expect(
      uploadConvertedWebpRoomImage(converted, ''),
    ).rejects.toMatchObject({
      status: 400,
      code: 'ROOM_ID_REQUIRED_FOR_PRESIGN',
    })

    axiosClient.defaults.adapter = async (config) =>
      buildOkResponse(config, {
        success: true,
        message: 'OK',
        data: {
          key: 'rooms/r-77/main.webp',
          upload_url: 'https://s3.local/r-77',
          expires_in: 600,
        },
      })

    globalThis.fetch = Object.assign(
      async () => new Response(null, { status: 200 }),
      { preconnect: originalFetch.preconnect },
    )

    const uploaded = await uploadConvertedWebpRoomImage(converted, 'r-77')
    expect(uploaded).toEqual({
      key: 'rooms/r-77/main.webp',
      previewUrl: 'blob:http://localhost/preview',
      originalSizeBytes: 2048,
      convertedSizeBytes: 512,
    })
  })
})

describe('bookingService', () => {
  test('createBooking menormalisasi customer_phone, merapikan teks, dan mengisi array addon default', async () => {
    let sentBody: Record<string, unknown> = {}
    const expectedResult: CreateBookingResult = {
      booking_id: 'b-1',
      booking_code: 'KR-2026-001',
      status: 'PENDING_SOFT_HOLD',
      room_name: 'Deluxe',
      duration_months: 3,
      total_estimated_cost: 4_500_000,
      soft_hold_expires_at: '2026-12-13T00:00:00Z',
      whatsapp_confirm_url: 'https://wa.me/628111111111',
    }

    axiosClient.defaults.adapter = async (config) => {
      sentBody = parseBody(config.data)
      return buildOkResponse(config, {
        success: true,
        message: 'Created',
        data: expectedResult,
      })
    }

    const result = await createBooking({
      room_id: 'room-1',
      unit_id: '  unit-9  ',
      customer_name: '  Budi Santoso  ',
      customer_phone: '0812-3456-7890',
      occupation: '  Mahasiswa  ',
      check_in_date: '2026-12-20',
      duration_months: 3,
      addon_ids: [],
      daily_addons: [],
    })

    expect(sentBody).toEqual({
      room_id: 'room-1',
      unit_id: 'unit-9',
      customer_name: 'Budi Santoso',
      customer_phone: '6281234567890',
      occupation: 'Mahasiswa',
      check_in_date: '2026-12-20',
      duration_months: 3,
      addon_ids: [],
      daily_addons: [],
    })
    expect(result).toEqual(expectedResult)
  })

  test('trackBooking menormalkan kode ke huruf kapital dan mendeduplikasi request konkuren', async () => {
    let httpCallCount = 0
    let requestedUrl = ''
    const trackingData: BookingTrackingData = {
      booking_code: 'KR-2026-999',
      status: 'APPROVED',
      room_name: 'Exclusive',
      customer_name: 'Sari',
      check_in_date: '2026-12-15',
      duration_months: 6,
      total_estimated_cost: 9_000_000,
      can_submit_review: true,
    }

    axiosClient.defaults.adapter = async (config) => {
      httpCallCount += 1
      requestedUrl = config.url ?? ''
      await Promise.resolve()
      return buildOkResponse(config, {
        success: true,
        message: 'OK',
        data: trackingData,
      })
    }

    const [first, second] = await Promise.all([
      trackBooking('  kr-2026-999  '),
      trackBooking('KR-2026-999'),
    ])

    expect(httpCallCount).toBe(1)
    expect(requestedUrl).toBe('/bookings/KR-2026-999')
    expect(first).toEqual(trackingData)
    expect(second).toEqual(trackingData)
  })
})

describe('roomUnits services (public & admin)', () => {
  test('getRoomUnits mengambil daftar unit publik dan mendeduplikasi panggilan konkuren', async () => {
    let calls = 0
    let requestedUrl = ''

    axiosClient.defaults.adapter = async (config) => {
      calls += 1
      requestedUrl = config.url ?? ''
      await Promise.resolve()
      return buildOkResponse(config, {
        success: true,
        message: 'Daftar unit kamar berhasil diambil',
        data: {
          room_id: 'rm 1',
          units: [{ id: 'u1', code: 'D001', availability: 'available' }],
        },
      })
    }

    const [a, b] = await Promise.all([
      getRoomUnits('rm 1'),
      getRoomUnits('rm 1'),
    ])

    expect(calls).toBe(1)
    expect(requestedUrl).toBe('/rooms/rm%201/units')
    expect(a).toEqual({
      room_id: 'rm 1',
      units: [{ id: 'u1', code: 'D001', availability: 'available' }],
    })
    expect(b).toEqual(a)
  })

  test('getAdminRoomUnits, createAdminRoomUnit, updateAdminRoomUnit, dan deleteAdminRoomUnit memanggil endpoint spec dengan tepat', async () => {
    const requests: Array<{ method: string; url: string; body: unknown }> = []
    const sampleUnit: AdminRoomUnit = {
      id: 'u-1',
      code: 'D027',
      status: 'ACTIVE',
      availability: 'available',
      current_booking_code: null,
    }

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      requests.push({ method, url, body: parseBody(config.data) })

      if (method === 'GET') {
        return buildOkResponse(config, {
          success: true,
          message: 'OK',
          data: [sampleUnit],
        })
      }
      if (method === 'POST') {
        return buildOkResponse(
          config,
          { success: true, message: 'Created', data: sampleUnit },
          201,
        )
      }
      if (method === 'PATCH') {
        return buildOkResponse(config, {
          success: true,
          message: 'Updated',
          data: { ...sampleUnit, status: 'INACTIVE', code: 'D028' },
        })
      }
      return buildOkResponse(config, {
        success: true,
        message: 'Deleted',
        data: null,
      })
    }

    const list = await getAdminRoomUnits('rm-1')
    expect(list).toEqual([sampleUnit])

    const created = await createAdminRoomUnit('rm-1', { code: '  D027  ' })
    expect(created).toEqual(sampleUnit)

    const updated = await updateAdminRoomUnit('rm-1', 'u-1', {
      code: '  D028  ',
      status: 'INACTIVE',
    })
    expect(updated.status).toBe('INACTIVE')

    await deleteAdminRoomUnit('rm-1', 'u-1')

    expect(requests).toEqual([
      { method: 'GET', url: '/admin/rooms/rm-1/units', body: {} },
      {
        method: 'POST',
        url: '/admin/rooms/rm-1/units',
        body: { code: 'D027' },
      },
      {
        method: 'PATCH',
        url: '/admin/rooms/rm-1/units/u-1',
        body: { code: 'D028', status: 'INACTIVE' },
      },
      { method: 'DELETE', url: '/admin/rooms/rm-1/units/u-1', body: {} },
    ])
  })
})

describe('chatService & adminTicketService contracts', () => {
  test('sendChatMessage mengirim session_id & message dan memparsing respons llm_provider snake_case', async () => {
    let capturedBody: unknown = null
    let capturedUrl = ''

    const replySample: ChatReplyData = {
      session_id: 'sess_web_550e8400-e29b-41d4-a716-446655440000',
      reply: 'Deluxe saat ini tersedia 3 unit dengan tarif Rp1.500.000/bulan.',
      detected_intent: 'tanya_info_kamar',
      llm_provider: 'agnes_ai_api',
      ticket_created: false,
    }

    axiosClient.defaults.adapter = async (config) => {
      capturedUrl = config.url ?? ''
      capturedBody = parseBody(config.data)
      return buildOkResponse(config, {
        success: true,
        message: 'Balasan chat berhasil dibuat',
        data: replySample,
      })
    }

    const result = await sendChatMessage({
      session_id: 'sess_web_550e8400-e29b-41d4-a716-446655440000',
      message: '  Apakah tipe Deluxe masih tersedia?  ',
    })

    expect(capturedUrl).toBe('/chat')
    expect(capturedBody).toEqual({
      session_id: 'sess_web_550e8400-e29b-41d4-a716-446655440000',
      message: 'Apakah tipe Deluxe masih tersedia?',
    })
    expect(result).toEqual(replySample)
  })

  test('getAdminTickets & resolveAdminTicket mendukung skema tiket tanpa channel beserta field AI baru', async () => {
    const requests: Array<{ method: string; url: string }> = []
    const sampleTicket: AdminTicket = {
      id: 'tkt_301',
      sender_contact: 'sess_web_550e8400-e29b-41d4-a716-446655440000',
      message: 'Keran air di kamar mandi lantai 2 netes terus.',
      priority: 'HIGH',
      category: 'keluhan_fasilitas',
      room_number: null,
      summary: 'Keran air di kamar mandi lantai 2 netes terus.',
      status: 'OPEN',
      resolved_at: null,
      created_at: '2026-12-14T00:13:02Z',
    }

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      requests.push({ method, url })

      if (method === 'GET') {
        return buildOkResponse(config, {
          success: true,
          message: 'Daftar tiket keluhan berhasil diambil',
          data: [sampleTicket],
        })
      }

      return buildOkResponse(config, {
        success: true,
        message: 'Tiket keluhan ditandai selesai',
        data: { id: 'tkt_301', status: 'RESOLVED' },
      })
    }

    const tickets = await getAdminTickets()
    expect(tickets).toEqual([sampleTicket])
    expect('channel' in tickets[0]).toBe(false)

    const resolved = await resolveAdminTicket('tkt_301')
    expect(resolved).toEqual({ id: 'tkt_301', status: 'RESOLVED' })
    expect(requests).toEqual([
      { method: 'GET', url: '/admin/tickets' },
      { method: 'PATCH', url: '/admin/tickets/tkt_301/resolve' },
    ])
  })

  test('fixture mocks/admin/tickets.json mengikuti kontrak tanpa channel dan ber-sender sess_web_<uuid>', () => {
    const sessUuidPattern =
      /^sess_web_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

    expect(mockAdminTicketsData.length).toBeGreaterThan(0)
    for (const item of mockAdminTicketsData) {
      expect('channel' in item).toBe(false)
      expect(item.sender_contact).toMatch(sessUuidPattern)
      expect(item.priority).toBeDefined()
      expect(item.category).toBe('keluhan_fasilitas')
      expect('room_number' in item).toBe(true)
      expect(typeof item.summary).toBe('string')
      expect('resolved_at' in item).toBe(true)
    }
  })
})

describe('recommendationService contract', () => {
  test('getRecommendations mengirim profil 6-field dan memparsing recommendations serta warnings tanpa note', async () => {
    let capturedUrl = ''
    let capturedBody: Record<string, unknown> = {}
    let capturedTimeout = 0

    const sampleResponse: RecommendationResult = {
      recommendations: [
        {
          rank: 1,
          room_id: 'rm_exclusive',
          room_name: 'Exclusive',
          monthly_price: 2_000_000,
          available_stock: 15,
          match_score: 0.7042,
          matched_facilities: ['WiFi gratis'],
          suggested_addons: [],
        },
      ],
      warnings: ['Usia 19 di luar rentang data latih (21-40), hasil kurang dapat diandalkan.'],
    }

    axiosClient.defaults.adapter = async (config) => {
      capturedUrl = config.url ?? ''
      capturedBody = parseBody(config.data)
      capturedTimeout = config.timeout ?? 0
      return buildOkResponse(config, {
        success: true,
        message: 'Rekomendasi kamar berhasil dihasilkan',
        data: sampleResponse,
      })
    }

    const result = await getRecommendations({
      occupation_category: 'Pekerja kantoran',
      gender: 'Perempuan',
      main_reason: 'Lokasi dekat tempat kerja',
      desired_extra_facility: 'WiFi lebih cepat',
      age: 29,
      distance_to_work_km: 2,
    })

    expect(capturedUrl).toBe('/recommendations')
    expect(capturedTimeout).toBe(AI_CHAT_TIMEOUT_MS)
    expect(capturedBody).toEqual({
      occupation_category: 'Pekerja kantoran',
      gender: 'Perempuan',
      main_reason: 'Lokasi dekat tempat kerja',
      desired_extra_facility: 'WiFi lebih cepat',
      age: 29,
      distance_to_work_km: 2,
    })
    expect(result).toEqual(sampleResponse)
  })
})

describe('reviewService & adminReviewService contracts', () => {
  test('submitReview menormalkan booking_code & comment serta memakai timeout AI yang cukup', async () => {
    let capturedUrl = ''
    let capturedBody: Record<string, unknown> = {}
    let capturedTimeout = 0

    axiosClient.defaults.adapter = async (config) => {
      capturedUrl = config.url ?? ''
      capturedBody = parseBody(config.data)
      capturedTimeout = config.timeout ?? 0
      return buildOkResponse(
        config,
        {
          success: true,
          message: 'Terima kasih atas ulasan Anda!',
          data: null,
        },
        201,
      )
    }

    const message = await submitReview({
      booking_code: '  krt-2026-001 ',
      rating: 5,
      comment: '  Kamar bersih dan nyaman.  ',
    })

    expect(capturedUrl).toBe('/reviews')
    expect(capturedTimeout).toBe(AI_CHAT_TIMEOUT_MS)
    expect(capturedBody).toEqual({
      booking_code: 'KRT-2026-001',
      rating: 5,
      comment: 'Kamar bersih dan nyaman.',
    })
    expect(message).toBe('Terima kasih atas ulasan Anda!')
  })

  test('backfillAdminReviewSentiment memanggil POST /admin/reviews/backfill-sentiment dengan timeout backfill', async () => {
    let capturedMethod = ''
    let capturedUrl = ''
    let capturedTimeout = 0

    axiosClient.defaults.adapter = async (config) => {
      capturedMethod = (config.method ?? 'get').toUpperCase()
      capturedUrl = config.url ?? ''
      capturedTimeout = config.timeout ?? 0
      return buildOkResponse(config, {
        success: true,
        message: 'Backfill sentimen ulasan selesai',
        data: {
          processed: 3,
          updated: 2,
          failed: 1,
        },
      })
    }

    const result = await backfillAdminReviewSentiment()

    expect(capturedMethod).toBe('POST')
    expect(capturedUrl).toBe('/admin/reviews/backfill-sentiment')
    expect(capturedTimeout).toBe(BACKFILL_SENTIMENT_TIMEOUT_MS)
    expect(result).toEqual({
      processed: 3,
      updated: 2,
      failed: 1,
    })
  })
})

describe('adminAnalyticsService & adminWhatsappService contracts', () => {
  test('getAdminKpi & getOccupancyForecast memanggil endpoint analytics sesuai skema total_rooms + warnings', async () => {
    const requests: Array<{ url: string; params: unknown }> = []
    const sampleKpi: AdminKpiData = {
      total_rooms: 46,
      occupied_rooms: 40,
      available_rooms: 6,
      occupancy_rate_percentage: 87.0,
      pending_bookings_count: 1,
      open_tickets_count: 2,
      positive_sentiment_percentage: 86.7,
    }
    const sampleForecast: OccupancyForecastData = {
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
    }

    axiosClient.defaults.adapter = async (config) => {
      const url = config.url ?? ''
      requests.push({ url, params: config.params })
      if (url === '/admin/analytics/kpi') {
        return buildOkResponse(config, {
          success: true,
          message: 'OK',
          data: sampleKpi,
        })
      }
      return buildOkResponse(config, {
        success: true,
        message: 'OK',
        data: sampleForecast,
      })
    }

    const kpi = await getAdminKpi()
    const forecast = await getOccupancyForecast(6)

    expect(kpi).toEqual(sampleKpi)
    expect(forecast).toEqual(sampleForecast)
    expect('model_used' in forecast).toBe(false)
    expect(requests).toEqual([
      { url: '/admin/analytics/kpi', params: undefined },
      { url: '/admin/analytics/forecast', params: { months_ahead: 6 } },
    ])
  })

  test('adminWhatsappService memanggil GET/POST /admin/whatsapp/session dan GET /admin/whatsapp/qr', async () => {
    const requests: Array<{ method: string; url: string }> = []

    axiosClient.defaults.adapter = async (config) => {
      const method = (config.method ?? 'get').toUpperCase()
      const url = config.url ?? ''
      requests.push({ method, url })

      if (method === 'GET' && url === '/admin/whatsapp/session') {
        return buildOkResponse(config, {
          success: true,
          message: 'OK',
          data: { name: 'admin-kos-rindang-session', status: 'SCAN_QR_CODE' },
        })
      }
      if (method === 'POST' && url === '/admin/whatsapp/session') {
        return buildOkResponse(config, {
          success: true,
          message: 'OK',
          data: { name: 'admin-kos-rindang-session', status: 'SCAN_QR_CODE' },
        })
      }
      if (method === 'GET' && url === '/admin/whatsapp/qr') {
        return buildOkResponse(config, {
          success: true,
          message: 'OK',
          data: {
            status: 'SCAN_QR_CODE',
            qr: 'data:image/png;base64,iVBORw0KGgo=',
          },
        })
      }
      throw new Error(`Unexpected call: ${method} ${url}`)
    }

    const session = await getWhatsAppSession()
    const ensured = await ensureWhatsAppSession()
    const qr = await getWhatsAppQr()

    expect(session).toEqual({
      name: 'admin-kos-rindang-session',
      status: 'SCAN_QR_CODE',
    })
    expect(ensured.status).toBe('SCAN_QR_CODE')
    expect(qr).toEqual({
      status: 'SCAN_QR_CODE',
      qr: 'data:image/png;base64,iVBORw0KGgo=',
    })
    expect(requests).toEqual([
      { method: 'GET', url: '/admin/whatsapp/session' },
      { method: 'POST', url: '/admin/whatsapp/session' },
      { method: 'GET', url: '/admin/whatsapp/qr' },
    ])
  })
})
