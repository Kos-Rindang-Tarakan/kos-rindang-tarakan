import { afterEach, describe, expect, test } from 'bun:test'
import {
  buildPlaceholdImageUrl,
  buildWebpFileName,
  computeScaledDimensions,
  formatImageSize,
  getRoomFallbackGallery,
  getRoomFallbackImageSrc,
  resolveRoomGalleryImages,
  resolveRoomImageSrc,
  validateImageFile,
} from '../src/utils/image/index.ts'

const originalUseMock = import.meta.env.VITE_USE_MOCK
const originalS3BaseUrl = import.meta.env.VITE_S3_PUBLIC_BASE_URL

function restoreEnv(): void {
  if (originalUseMock === undefined) {
    delete import.meta.env.VITE_USE_MOCK
  } else {
    import.meta.env.VITE_USE_MOCK = originalUseMock
  }

  if (originalS3BaseUrl === undefined) {
    delete import.meta.env.VITE_S3_PUBLIC_BASE_URL
  } else {
    import.meta.env.VITE_S3_PUBLIC_BASE_URL = originalS3BaseUrl
  }
}

afterEach(() => {
  restoreEnv()
})

describe('roomImage', () => {
  test('buildPlaceholdImageUrl membentuk URL placehold.co dengan encoding query yang rapi', () => {
    expect(buildPlaceholdImageUrl('Kamar Ekonomi')).toBe(
      'https://placehold.co/600x400?text=Kamar+Ekonomi',
    )
    expect(buildPlaceholdImageUrl('   ')).toBe(
      'https://placehold.co/600x400?text=Kos+Rindang',
    )
    expect(buildPlaceholdImageUrl('Deluxe & AC', 800, 600)).toBe(
      'https://placehold.co/800x600?text=Deluxe+%26+AC',
    )
  })

  test('getRoomFallbackImageSrc menggunakan placehold.co pada live mode tanpa duplikasi awalan Kamar', () => {
    import.meta.env.VITE_USE_MOCK = 'false'

    expect(getRoomFallbackImageSrc('Kamar Ekonomi', 'Kamar')).toBe(
      'https://placehold.co/600x400?text=Kamar+Ekonomi',
    )
    expect(getRoomFallbackImageSrc('Exclusive Suite', 'Kamar')).toBe(
      'https://placehold.co/600x400?text=Kamar+Exclusive+Suite',
    )
    expect(getRoomFallbackImageSrc('', null)).toBe(
      'https://placehold.co/600x400?text=Kos+Rindang',
    )
  })

  test('getRoomFallbackImageSrc dan getRoomFallbackGallery memakai aset lokal saat VITE_USE_MOCK=true', () => {
    import.meta.env.VITE_USE_MOCK = 'true'

    expect(getRoomFallbackImageSrc('Ekonomi Hemat')).toBe(
      '/images/kamar-ekonomi-interior.jpg',
    )
    expect(getRoomFallbackImageSrc('Exclusive Twin')).toBe(
      '/images/kamar-exclusive-interior.jpg',
    )
    expect(getRoomFallbackImageSrc('Deluxe Studio')).toBe(
      '/images/kamar-deluxe-interior.jpg',
    )

    const mockGallery = getRoomFallbackGallery('Exclusive')
    expect(mockGallery.length).toBeGreaterThan(1)
    expect(mockGallery[0]).toBe('/images/kamar-exclusive-interior.jpg')
  })

  test('resolveRoomImageSrc menangani URL langsung, S3 key, dan fallback kosong sesuai env', () => {
    import.meta.env.VITE_USE_MOCK = 'false'
    import.meta.env.VITE_S3_PUBLIC_BASE_URL =
      'http://127.0.0.1:9000/kos-rindang-assets/'

    expect(resolveRoomImageSrc('  https://cdn.example.com/room.webp  ')).toBe(
      'https://cdn.example.com/room.webp',
    )
    expect(resolveRoomImageSrc('/images/custom.jpg')).toBe('/images/custom.jpg')
    expect(resolveRoomImageSrc('blob:http://localhost:5173/abc')).toBe(
      'blob:http://localhost:5173/abc',
    )
    expect(resolveRoomImageSrc('data:image/webp;base64,AAAA')).toBe(
      'data:image/webp;base64,AAAA',
    )

    expect(
      resolveRoomImageSrc('rooms/room-1/foto depan.webp', 'Deluxe', 'Kamar'),
    ).toBe(
      'http://127.0.0.1:9000/kos-rindang-assets/rooms/room-1/foto%20depan.webp',
    )

    delete import.meta.env.VITE_S3_PUBLIC_BASE_URL
    expect(
      resolveRoomImageSrc('rooms/room-1/foto.webp', 'Kamar Deluxe', 'Foto Utama'),
    ).toBe('https://placehold.co/600x400?text=Foto+Utama+Kamar+Deluxe')
  })

  test('resolveRoomGalleryImages menggabungkan thumbnail dan gallery_keys tanpa duplikat serta fallback saat kosong', () => {
    import.meta.env.VITE_USE_MOCK = 'false'
    import.meta.env.VITE_S3_PUBLIC_BASE_URL =
      'https://cdn.kosrindang.test/assets'

    expect(
      resolveRoomGalleryImages({
        name: 'Deluxe',
        thumbnail_key: null,
        gallery_keys: [],
      }),
    ).toEqual(['https://placehold.co/600x400?text=Detail+Kamar+Deluxe'])

    expect(
      resolveRoomGalleryImages({
        name: 'Deluxe',
        thumbnail_key: 'rooms/d1/main.webp',
        gallery_keys: ['rooms/d1/main.webp', 'rooms/d1/bath.webp', '  '],
      }),
    ).toEqual([
      'https://cdn.kosrindang.test/assets/rooms/d1/main.webp',
      'https://cdn.kosrindang.test/assets/rooms/d1/bath.webp',
    ])
  })
})

describe('convertToWebp pure helpers', () => {
  test('buildWebpFileName menormalisasi nama file dan mengganti ekstensi ke .webp', () => {
    expect(buildWebpFileName('Foto Kamar (Depan)!!.PNG')).toBe(
      'foto-kamar-depan.webp',
    )
    expect(buildWebpFileName('...png')).toBe('room-image.webp')
    expect(buildWebpFileName('')).toBe('room-image.webp')

    const longName = `${'a'.repeat(80)}.jpeg`
    expect(buildWebpFileName(longName)).toBe(`${'a'.repeat(48)}.webp`)
  })

  test('computeScaledDimensions menghitung skala proporsional tanpa upscale', () => {
    expect(computeScaledDimensions(800, 600, 1600, 1600)).toEqual({
      width: 800,
      height: 600,
    })
    expect(computeScaledDimensions(3200, 1600, 1600, 1600)).toEqual({
      width: 1600,
      height: 800,
    })
    expect(() => computeScaledDimensions(0, 600, 1600, 1600)).toThrow(
      'Dimensi gambar tidak valid atau file gambar rusak.',
    )
    expect(() => computeScaledDimensions(800, -10, 1600, 1600)).toThrow(
      'Dimensi gambar tidak valid atau file gambar rusak.',
    )
  })

  test('validateImageFile memvalidasi file kosong, ukuran maksimum, MIME, dan ekstensi', () => {
    const emptyFile = new File([], 'empty.png', { type: 'image/png' })
    expect(() => validateImageFile(emptyFile, 1024)).toThrow(
      'File gambar kosong dan tidak dapat diproses.',
    )

    const oversizedFile = new File(['123456'], 'big.jpg', {
      type: 'image/jpeg',
    })
    expect(() => validateImageFile(oversizedFile, 3)).toThrow(
      'Ukuran file terlalu besar (maksimal 3 B).',
    )

    const unsupportedFile = new File(['abc'], 'dokumen.pdf', {
      type: 'application/pdf',
    })
    expect(() => validateImageFile(unsupportedFile, 1024)).toThrow(
      'Format file tidak didukung. Gunakan foto JPG, PNG, WebP, AVIF, GIF, atau BMP.',
    )

    const validMimeFile = new File(['ok'], 'photo.jpg', { type: 'image/jpeg' })
    expect(() => validateImageFile(validMimeFile, 1024)).not.toThrow()

    const validExtOnlyFile = new File(['ok'], 'photo.PNG', { type: '' })
    expect(() => validateImageFile(validExtOnlyFile, 1024)).not.toThrow()
  })

  test('formatImageSize memformat B, KB, dan MB dengan pemisah desimal koma', () => {
    expect(formatImageSize(512)).toBe('512 B')
    expect(formatImageSize(2048)).toBe('2 KB')
    expect(formatImageSize(1.5 * 1024 * 1024)).toBe('1,5 MB')
  })
})
