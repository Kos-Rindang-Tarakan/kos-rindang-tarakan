import { axiosClient } from '../../api/axiosClient.ts'
import type {
  AdminAddonPayload,
  AdminAddonUpdatePayload,
  AdminRoomPayload,
  AdminRoomUnit,
  AdminRoomUpdatePayload,
  CreateAdminRoomUnitPayload,
  PresignRoomImagePayload,
  PresignedRoomImageData,
  UpdateAdminRoomUnitPayload,
  UploadedRoomImageResult,
} from '../../types/admin.ts'
import { ApiRequestError, type ApiResponse } from '../../types/api.ts'
import type { Addon, Room, RoomDetail } from '../../types/room.ts'
import {
  convertImageToWebp,
  type ConvertedWebpResult,
} from '../../utils/image/index.ts'
import {
  USE_MOCK,
  readMockAddons,
  readMockAdminBookings,
  readMockRoomUnits,
  readMockRooms,
  simulateLatency,
  writeMockAddons,
  writeMockRoomUnits,
  writeMockRooms,
} from '../mockHelper.ts'

function slugifyId(prefix: string, name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 24)
  return `${prefix}_${slug || Date.now().toString(36)}`
}

export async function getAdminRooms(): Promise<RoomDetail[]> {
  if (USE_MOCK) {
    await simulateLatency(180)
    return readMockRooms()
  }

  const listResponse = await axiosClient.get<ApiResponse<Room[]>>('/rooms')
  const rooms = listResponse.data.data

  const hydrated = await Promise.allSettled(
    rooms.map((room) =>
      axiosClient.get<ApiResponse<RoomDetail>>(
        `/rooms/${encodeURIComponent(room.id)}`,
      ),
    ),
  )

  return rooms.map((room, index) => {
    const detailResult = hydrated[index]
    if (detailResult && detailResult.status === 'fulfilled') {
      return detailResult.value.data.data
    }
    return {
      ...room,
      description: '',
      gallery_keys: [],
    }
  })
}

export async function createAdminRoom(
  payload: AdminRoomPayload,
): Promise<RoomDetail> {
  if (USE_MOCK) {
    await simulateLatency(280)
    const name = payload.name.trim()
    const issues = []
    if (!name) issues.push({ field: 'name', issue: 'Nama tipe kamar wajib diisi' })
    if (payload.monthly_price <= 0) {
      issues.push({ field: 'monthly_price', issue: 'Harga bulanan harus lebih dari 0' })
    }
    if (issues.length > 0) {
      throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', issues)
    }

    const rooms = readMockRooms()
    if (rooms.some((r) => r.name.toLowerCase() === name.toLowerCase())) {
      throw new ApiRequestError(
        'Nama tipe kamar sudah terdaftar',
        409,
        'ROOM_NAME_ALREADY_EXISTS',
      )
    }

    const newRoom: RoomDetail = {
      id: slugifyId('rm', name),
      name,
      description: payload.description?.trim() || null,
      monthly_price: payload.monthly_price,
      total_units: 0,
      available_stock: 0,
      soft_held_units: 0,
      facilities: payload.facilities.filter(Boolean),
      thumbnail_key: payload.thumbnail_key?.trim() || null,
      gallery_keys: payload.gallery_keys.filter(Boolean),
    }

    writeMockRooms([...rooms, newRoom])
    return newRoom
  }

  const response = await axiosClient.post<ApiResponse<RoomDetail>>(
    '/admin/rooms',
    payload,
  )
  return response.data.data
}

export async function updateAdminRoom(
  roomId: string,
  payload: AdminRoomUpdatePayload,
): Promise<RoomDetail> {
  if (USE_MOCK) {
    await simulateLatency(260)
    const rooms = readMockRooms()
    const index = rooms.findIndex((item) => item.id === roomId)
    if (index === -1) {
      throw new ApiRequestError(
        'Tipe kamar tidak ditemukan',
        404,
        'ROOM_NOT_FOUND',
      )
    }

    const existing = rooms[index]
    const nextName = payload.name?.trim() || existing.name
    if (
      rooms.some(
        (r) =>
          r.id !== roomId && r.name.toLowerCase() === nextName.toLowerCase(),
      )
    ) {
      throw new ApiRequestError(
        'Nama tipe kamar sudah terdaftar',
        409,
        'ROOM_NAME_ALREADY_EXISTS',
      )
    }

    const updated: RoomDetail = {
      ...existing,
      name: nextName,
      description:
        payload.description === undefined
          ? existing.description
          : payload.description?.trim() || null,
      monthly_price: payload.monthly_price ?? existing.monthly_price,
      facilities: payload.facilities ?? existing.facilities,
      thumbnail_key:
        payload.thumbnail_key === undefined
          ? existing.thumbnail_key
          : payload.thumbnail_key?.trim() || null,
      gallery_keys: payload.gallery_keys ?? existing.gallery_keys,
    }

    rooms[index] = updated
    writeMockRooms(rooms)
    return updated
  }

  const response = await axiosClient.patch<ApiResponse<RoomDetail>>(
    `/admin/rooms/${encodeURIComponent(roomId)}`,
    payload,
  )
  return response.data.data
}

export async function deleteAdminRoom(roomId: string): Promise<void> {
  if (USE_MOCK) {
    await simulateLatency(240)
    const rooms = readMockRooms()
    const existing = rooms.find((item) => item.id === roomId)
    if (!existing) {
      throw new ApiRequestError(
        'Tipe kamar tidak ditemukan',
        404,
        'ROOM_NOT_FOUND',
      )
    }

    const hasActiveBooking = readMockAdminBookings().some(
      (booking) =>
        booking.room_id === roomId &&
        (booking.status === 'PENDING_SOFT_HOLD' || booking.status === 'APPROVED'),
    )
    if (hasActiveBooking) {
      throw new ApiRequestError(
        'Tipe kamar tidak dapat dihapus karena masih memiliki riwayat pemesanan aktif.',
        409,
        'ROOM_IN_USE',
      )
    }

    writeMockRooms(rooms.filter((item) => item.id !== roomId))
    return
  }

  await axiosClient.delete<ApiResponse<null>>(
    `/admin/rooms/${encodeURIComponent(roomId)}`,
  )
}

export async function getAdminRoomUnits(
  roomId: string,
): Promise<AdminRoomUnit[]> {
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
    return readMockRoomUnits(roomId)
  }

  const response = await axiosClient.get<ApiResponse<AdminRoomUnit[]>>(
    `/admin/rooms/${encodeURIComponent(roomId)}/units`,
  )
  return response.data.data
}

export async function createAdminRoomUnit(
  roomId: string,
  payload: CreateAdminRoomUnitPayload,
): Promise<AdminRoomUnit> {
  const cleanCode = payload.code.trim()

  if (USE_MOCK) {
    await simulateLatency(200)
    const room = readMockRooms().find((item) => item.id === roomId)
    if (!room) {
      throw new ApiRequestError(
        'Data tipe kamar tidak ditemukan',
        404,
        'ROOM_NOT_FOUND',
      )
    }
    if (!cleanCode) {
      throw new ApiRequestError('Validation failed', 400, 'VALIDATION_ERROR', [
        { field: 'code', issue: 'Kode unit wajib diisi' },
      ])
    }

    const units = readMockRoomUnits(roomId)
    if (units.some((u) => u.code.toLowerCase() === cleanCode.toLowerCase())) {
      throw new ApiRequestError(
        'Kode unit sudah ada untuk tipe kamar ini',
        409,
        'UNIT_CODE_ALREADY_EXISTS',
      )
    }

    const created: AdminRoomUnit = {
      id: slugifyId('unit', `${roomId}_${cleanCode}`),
      code: cleanCode,
      status: 'ACTIVE',
      availability: 'available',
      current_booking_code: null,
    }
    writeMockRoomUnits(roomId, [...units, created])
    return created
  }

  const response = await axiosClient.post<ApiResponse<AdminRoomUnit>>(
    `/admin/rooms/${encodeURIComponent(roomId)}/units`,
    { code: cleanCode },
  )
  return response.data.data
}

export async function updateAdminRoomUnit(
  roomId: string,
  unitId: string,
  payload: UpdateAdminRoomUnitPayload,
): Promise<AdminRoomUnit> {
  const normalizedPayload: UpdateAdminRoomUnitPayload = {
    ...(payload.code !== undefined ? { code: payload.code.trim() } : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
  }

  if (USE_MOCK) {
    await simulateLatency(200)
    const room = readMockRooms().find((item) => item.id === roomId)
    if (!room) {
      throw new ApiRequestError(
        'Data tipe kamar tidak ditemukan',
        404,
        'ROOM_NOT_FOUND',
      )
    }

    const units = readMockRoomUnits(roomId)
    const index = units.findIndex((item) => item.id === unitId)
    if (index === -1) {
      throw new ApiRequestError(
        'Data unit kamar tidak ditemukan',
        404,
        'UNIT_NOT_FOUND',
      )
    }

    const existing = units[index]
    if (normalizedPayload.code !== undefined) {
      if (!normalizedPayload.code) {
        throw new ApiRequestError(
          'Validation failed',
          400,
          'VALIDATION_ERROR',
          [{ field: 'code', issue: 'Kode unit tidak boleh kosong' }],
        )
      }
      if (
        units.some(
          (item) =>
            item.id !== unitId &&
            item.code.toLowerCase() === normalizedPayload.code?.toLowerCase(),
        )
      ) {
        throw new ApiRequestError(
          'Kode unit sudah ada untuk tipe kamar ini',
          409,
          'UNIT_CODE_ALREADY_EXISTS',
        )
      }
    }

    if (
      normalizedPayload.status === 'INACTIVE' &&
      existing.availability !== 'available'
    ) {
      throw new ApiRequestError(
        'Unit kamar sedang terisi dan tidak dapat dinonaktifkan',
        409,
        'UNIT_IN_USE',
      )
    }

    const updated: AdminRoomUnit = {
      ...existing,
      code: normalizedPayload.code ?? existing.code,
      status: normalizedPayload.status ?? existing.status,
    }
    units[index] = updated
    writeMockRoomUnits(roomId, units)
    return updated
  }

  const response = await axiosClient.patch<ApiResponse<AdminRoomUnit>>(
    `/admin/rooms/${encodeURIComponent(roomId)}/units/${encodeURIComponent(unitId)}`,
    normalizedPayload,
  )
  return response.data.data
}

export async function deleteAdminRoomUnit(
  roomId: string,
  unitId: string,
): Promise<void> {
  if (USE_MOCK) {
    await simulateLatency(200)
    const room = readMockRooms().find((item) => item.id === roomId)
    if (!room) {
      throw new ApiRequestError(
        'Data tipe kamar tidak ditemukan',
        404,
        'ROOM_NOT_FOUND',
      )
    }

    const units = readMockRoomUnits(roomId)
    const existing = units.find((item) => item.id === unitId)
    if (!existing) {
      throw new ApiRequestError(
        'Data unit kamar tidak ditemukan',
        404,
        'UNIT_NOT_FOUND',
      )
    }

    if (existing.availability !== 'available' || existing.current_booking_code) {
      throw new ApiRequestError(
        'Unit kamar memiliki riwayat pemesanan',
        409,
        'UNIT_IN_USE',
      )
    }

    writeMockRoomUnits(
      roomId,
      units.filter((item) => item.id !== unitId),
    )
    return
  }

  await axiosClient.delete<ApiResponse<null>>(
    `/admin/rooms/${encodeURIComponent(roomId)}/units/${encodeURIComponent(unitId)}`,
  )
}

export async function getAdminAddons(): Promise<Addon[]> {
  if (USE_MOCK) {
    await simulateLatency(160)
    return readMockAddons()
  }

  const response = await axiosClient.get<ApiResponse<Addon[]>>('/addons')
  return response.data.data
}

export async function createAdminAddon(
  payload: AdminAddonPayload,
): Promise<Addon> {
  if (USE_MOCK) {
    await simulateLatency(240)
    const name = payload.name.trim()
    const issues = []
    if (!name) {
      issues.push({
        field: 'name',
        issue: 'Nama fasilitas tambahan wajib diisi',
      })
    }
    if (!Number.isFinite(payload.price) || payload.price <= 0) {
      issues.push({
        field: 'price',
        issue: 'Tarif fasilitas tambahan wajib lebih dari 0',
      })
    }
    if (payload.pricing_unit !== 'MONTH' && payload.pricing_unit !== 'DAY') {
      issues.push({
        field: 'pricing_unit',
        issue: 'Satuan tarif harus MONTH atau DAY',
      })
    }
    if (issues.length > 0) {
      throw new ApiRequestError('Validasi input gagal', 400, 'VALIDATION_ERROR', issues)
    }

    const addons = readMockAddons()
    if (addons.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      throw new ApiRequestError(
        'Nama fasilitas tambahan sudah ada',
        409,
        'ADDON_NAME_ALREADY_EXISTS',
      )
    }

    const created: Addon = {
      id: slugifyId('addon', name),
      name,
      price: payload.price,
      pricing_unit: payload.pricing_unit,
    }
    writeMockAddons([...addons, created])
    return created
  }

  const response = await axiosClient.post<ApiResponse<Addon>>(
    '/admin/addons',
    payload,
  )
  return response.data.data
}

export async function updateAdminAddon(
  addonId: string,
  payload: AdminAddonUpdatePayload,
): Promise<Addon> {
  if (USE_MOCK) {
    await simulateLatency(240)
    const addons = readMockAddons()
    const index = addons.findIndex((item) => item.id === addonId)
    if (index === -1) {
      throw new ApiRequestError(
        'Fasilitas tambahan tidak ditemukan',
        404,
        'ADDON_NOT_FOUND',
      )
    }

    const existing = addons[index]
    const nextName = payload.name?.trim() || existing.name
    if (
      addons.some(
        (item) =>
          item.id !== addonId &&
          item.name.toLowerCase() === nextName.toLowerCase(),
      )
    ) {
      throw new ApiRequestError(
        'Nama fasilitas tambahan sudah ada',
        409,
        'ADDON_NAME_ALREADY_EXISTS',
      )
    }

    const updated: Addon = {
      ...existing,
      name: nextName,
      price: payload.price ?? existing.price,
      pricing_unit: payload.pricing_unit ?? existing.pricing_unit,
    }
    addons[index] = updated
    writeMockAddons(addons)
    return updated
  }

  const response = await axiosClient.patch<ApiResponse<Addon>>(
    `/admin/addons/${encodeURIComponent(addonId)}`,
    payload,
  )
  return response.data.data
}

export async function deleteAdminAddon(addonId: string): Promise<void> {
  if (USE_MOCK) {
    await simulateLatency(220)
    const addons = readMockAddons()
    if (!addons.some((item) => item.id === addonId)) {
      throw new ApiRequestError(
        'Fasilitas tambahan tidak ditemukan',
        404,
        'ADDON_NOT_FOUND',
      )
    }

    writeMockAddons(addons.filter((item) => item.id !== addonId))
    return
  }

  await axiosClient.delete<ApiResponse<null>>(
    `/admin/addons/${encodeURIComponent(addonId)}`,
  )
}

interface RawPresignResponse {
  key: string
  upload_url?: string
  uploadUrl?: string
  expires_in?: number
  expiresIn?: number
}

export async function presignRoomImage(
  roomId: string,
): Promise<PresignedRoomImageData> {
  const cleanRoomId = roomId.trim()
  if (!cleanRoomId) {
    throw new ApiRequestError(
      'ID tipe kamar wajib tersedia sebelum meminta URL unggah gambar.',
      400,
      'ROOM_ID_REQUIRED_FOR_PRESIGN',
    )
  }

  const payload: PresignRoomImagePayload = { room_id: cleanRoomId }

  const response = await axiosClient.post<ApiResponse<RawPresignResponse>>(
    '/admin/rooms/images/presign',
    payload,
  )
  const raw = response.data.data
  const uploadUrl = (raw.upload_url || raw.uploadUrl || '').trim()
  if (!raw.key || !uploadUrl) {
    throw new ApiRequestError(
      'Server tidak mengembalikan URL unggah gambar yang valid.',
      500,
      'INVALID_PRESIGN_RESPONSE',
    )
  }

  return {
    key: raw.key,
    upload_url: uploadUrl,
    expires_in: raw.expires_in ?? raw.expiresIn ?? 900,
  }
}

export async function uploadFileToPresignedUrl(
  uploadUrl: string,
  webpFile: File,
): Promise<void> {
  let uploadResponse: Response
  try {
    uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'image/webp',
      },
      body: webpFile,
    })
  } catch {
    throw new ApiRequestError(
      'Gagal mengunggah gambar ke server penyimpanan (kemungkinan CORS bucket atau koneksi S3/R2 belum aktif).',
      0,
      'IMAGE_UPLOAD_NETWORK_ERROR',
    )
  }

  if (!uploadResponse.ok) {
    throw new ApiRequestError(
      `Server penyimpanan menolak unggahan gambar (status ${uploadResponse.status}).`,
      uploadResponse.status,
      'IMAGE_UPLOAD_FAILED',
    )
  }
}

export async function uploadConvertedWebpRoomImage(
  converted: ConvertedWebpResult,
  roomId: string,
): Promise<UploadedRoomImageResult> {
  const cleanRoomId = roomId.trim()
  if (!cleanRoomId) {
    throw new ApiRequestError(
      'ID tipe kamar wajib tersedia sebelum mengunggah gambar ke storage.',
      400,
      'ROOM_ID_REQUIRED_FOR_PRESIGN',
    )
  }

  if (USE_MOCK) {
    await simulateLatency(180)
    const key = `rooms/${cleanRoomId}/${crypto.randomUUID()}.webp`
    return {
      key,
      previewUrl: converted.previewUrl,
      originalSizeBytes: converted.originalSizeBytes,
      convertedSizeBytes: converted.convertedSizeBytes,
    }
  }

  const presigned = await presignRoomImage(cleanRoomId)
  await uploadFileToPresignedUrl(presigned.upload_url, converted.file)

  return {
    key: presigned.key,
    previewUrl: converted.previewUrl,
    originalSizeBytes: converted.originalSizeBytes,
    convertedSizeBytes: converted.convertedSizeBytes,
  }
}

export async function uploadRoomImage(
  file: File,
  roomId: string,
): Promise<UploadedRoomImageResult> {
  let converted: ConvertedWebpResult
  try {
    converted = await convertImageToWebp(file)
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Gagal mengonversi gambar ke format WebP.'
    throw new ApiRequestError(message, 400, 'IMAGE_CONVERSION_FAILED')
  }

  try {
    return await uploadConvertedWebpRoomImage(converted, roomId)
  } catch (error) {
    URL.revokeObjectURL(converted.previewUrl)
    throw error
  }
}
