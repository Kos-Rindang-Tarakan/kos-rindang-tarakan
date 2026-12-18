const ROOM_FALLBACK_GALLERIES = {
  ekonomi: [
    '/images/kamar-ekonomi-interior.jpg',
    '/images/eksterior-fasad-unit-teras-dua-lantai.jpg',
    '/images/halaman-koridor-paving-kos-rindang.jpg',
    '/images/halaman-parkir-motor-gedung-dua-lantai.jpg',
  ],
  deluxe: [
    '/images/kamar-deluxe-interior.jpg',
    '/images/eksterior-gedung-balkon-parkir-motor.jpg',
    '/images/area-parkir-dan-gedung-tiga-lantai.jpg',
    '/images/halaman-parkir-motor-gedung-dua-lantai.jpg',
  ],
  exclusive: [
    '/images/kamar-exclusive-interior.jpg',
    '/images/kamar-exclusive-dapur-mini.jpg',
    '/images/kamar-exclusive-balkon-belakang.jpg',
    '/images/fasad-utama-kompleks-kos-rindang.jpg',
    '/images/area-parkir-dan-gedung-tiga-lantai.jpg',
  ],
} as const

type RoomCategoryKey = keyof typeof ROOM_FALLBACK_GALLERIES

function isMockModeEnabled(): boolean {
  return (import.meta.env.VITE_USE_MOCK || '').trim() === 'true'
}

function detectRoomCategory(hint?: string | null): RoomCategoryKey {
  const normalized = (hint || '').toLowerCase()
  if (normalized.includes('ekonomi')) return 'ekonomi'
  if (normalized.includes('exclusive')) return 'exclusive'
  return 'deluxe'
}

function getS3PublicBaseUrl(): string {
  return (import.meta.env.VITE_S3_PUBLIC_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
}

function encodeObjectKey(key: string): string {
  return key
    .replace(/^\/+/, '')
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

/**
 * Membangun URL `https://placehold.co/<width>x<height>?text=...` dengan pemisah `+`.
 */
export function buildPlaceholdImageUrl(
  text: string,
  width = 600,
  height = 400,
): string {
  const cleanText = text.trim() || 'Kos Rindang'
  const encodedWords = cleanText
    .split(/\s+/)
    .map((word) => encodeURIComponent(word))
    .join('+')
  return `https://placehold.co/${width}x${height}?text=${encodedWords}`
}

function formatRoomPlaceholderText(
  roomHint?: string | null,
  sectionLabel?: string | null,
): string {
  const cleanRoom = (roomHint || '').trim()
  const cleanSection = (sectionLabel || '').trim()

  if (cleanSection && cleanRoom) {
    if (
      cleanSection.toLowerCase() === 'kamar' &&
      /^kamar\b/i.test(cleanRoom)
    ) {
      return cleanRoom
    }
    return `${cleanSection} ${cleanRoom}`
  }

  if (cleanRoom) {
    return /^kamar\b/i.test(cleanRoom) ? cleanRoom : `Kamar ${cleanRoom}`
  }

  return cleanSection || 'Kos Rindang'
}

/**
 * Mengembalikan gambar fallback saat key kosong atau gambar S3 gagal dimuat:
 * - Mode mock (`VITE_USE_MOCK=true`): memakai foto lokal kurasi `/images/...`
 * - Mode live BE: memakai `https://placehold.co/600x400?text=...` sesuai bagian & nama kamar
 */
export function getRoomFallbackImageSrc(
  roomHint?: string | null,
  sectionLabel?: string | null,
): string {
  if (isMockModeEnabled()) {
    return ROOM_FALLBACK_GALLERIES[detectRoomCategory(roomHint)][0]
  }
  return buildPlaceholdImageUrl(
    formatRoomPlaceholderText(roomHint, sectionLabel),
  )
}

/**
 * Mengembalikan daftar gambar fallback galeri saat DB belum memiliki gambar:
 * - Mode mock: koleksi foto lokal multi-sudut
 * - Mode live BE: 1 placeholder `placehold.co` kontekstual
 */
export function getRoomFallbackGallery(
  roomHint?: string | null,
  sectionLabel = 'Detail Kamar',
): string[] {
  if (isMockModeEnabled()) {
    return [...ROOM_FALLBACK_GALLERIES[detectRoomCategory(roomHint)]]
  }
  return [getRoomFallbackImageSrc(roomHint, sectionLabel)]
}

/**
 * Resolusi `thumbnail_key` / item `gallery_keys` menjadi URL tampil yang valid.
 * Mendukung URL penuh (`https://...`), path publik (`/images/...`), `blob:`/`data:`,
 * object key S3 (jika `VITE_S3_PUBLIC_BASE_URL` disetel), serta fallback placeholder/mock.
 */
export function resolveRoomImageSrc(
  keyOrUrl?: string | null,
  roomHint?: string | null,
  sectionLabel?: string | null,
): string {
  const clean = (keyOrUrl || '').trim()
  if (!clean) {
    return getRoomFallbackImageSrc(roomHint, sectionLabel)
  }

  if (/^(https?:\/\/|\/|blob:|data:)/i.test(clean)) {
    return clean
  }

  const s3PublicBase = getS3PublicBaseUrl()
  if (s3PublicBase) {
    const encodedKey = encodeObjectKey(clean)
    if (encodedKey) {
      return `${s3PublicBase}/${encodedKey}`
    }
  }

  return getRoomFallbackImageSrc(roomHint || clean, sectionLabel)
}

/**
 * Membangun daftar URL foto terurut dan unik untuk galeri detail kamar.
 * Jika kamar belum memiliki foto di DB (`thumbnail_key: null` & `gallery_keys: []`),
 * mode mock menampilkan koleksi foto lokal, sedangkan mode live menampilkan placeholder `placehold.co`.
 */
export function resolveRoomGalleryImages(room: {
  name: string
  thumbnail_key?: string | null
  gallery_keys?: string[]
}): string[] {
  const rawKeys = [
    room.thumbnail_key ?? '',
    ...(room.gallery_keys ?? []),
  ]
    .map((value) => value.trim())
    .filter(Boolean)

  if (rawKeys.length === 0) {
    return getRoomFallbackGallery(room.name, 'Detail Kamar')
  }

  const resolved = Array.from(
    new Set(
      rawKeys.map((key, index) =>
        resolveRoomImageSrc(
          key,
          room.name,
          index === 0 ? 'Foto Utama' : `Galeri ${index}`,
        ),
      ),
    ),
  )

  return resolved.length > 0
    ? resolved
    : getRoomFallbackGallery(room.name, 'Detail Kamar')
}
