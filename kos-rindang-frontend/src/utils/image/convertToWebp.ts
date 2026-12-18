const DEFAULT_MAX_WIDTH = 1600
const DEFAULT_MAX_HEIGHT = 1600
const DEFAULT_WEBP_QUALITY = 0.85
const DEFAULT_MAX_INPUT_BYTES = 15 * 1024 * 1024 // 15 MB

const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/bmp',
])

const SUPPORTED_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'avif',
  'gif',
  'bmp',
])

export interface ConvertToWebpOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number
  maxInputSizeBytes?: number
}

export interface ConvertedWebpResult {
  file: File
  previewUrl: string
  originalSizeBytes: number
  convertedSizeBytes: number
  width: number
  height: number
}

interface DecodedImageSource {
  width: number
  height: number
  draw: (ctx: CanvasRenderingContext2D, targetWidth: number, targetHeight: number) => void
  cleanup: () => void
}

function getFileExtension(filename: string): string {
  const clean = filename.trim().toLowerCase()
  const dotIndex = clean.lastIndexOf('.')
  return dotIndex >= 0 ? clean.slice(dotIndex + 1) : ''
}

export function buildWebpFileName(originalName: string): string {
  const withoutExt = originalName.trim().replace(/\.[^.]+$/, '')
  const safeStem = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return `${safeStem || 'room-image'}.webp`
}

export function computeScaledDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  if (sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error('Dimensi gambar tidak valid atau file gambar rusak.')
  }

  const ratio = Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight, 1)
  return {
    width: Math.max(1, Math.round(sourceWidth * ratio)),
    height: Math.max(1, Math.round(sourceHeight * ratio)),
  }
}

export function validateImageFile(
  file: File,
  maxInputSizeBytes: number,
): void {
  if (file.size <= 0) {
    throw new Error('File gambar kosong dan tidak dapat diproses.')
  }

  if (file.size > maxInputSizeBytes) {
    throw new Error(
      `Ukuran file terlalu besar (maksimal ${formatImageSize(maxInputSizeBytes)}).`,
    )
  }

  const mime = file.type.trim().toLowerCase()
  const ext = getFileExtension(file.name)
  const isSupportedMime = mime ? SUPPORTED_MIME_TYPES.has(mime) : false
  const isSupportedExt = ext ? SUPPORTED_EXTENSIONS.has(ext) : false

  if (!isSupportedMime && !isSupportedExt) {
    throw new Error(
      'Format file tidak didukung. Gunakan foto JPG, PNG, WebP, AVIF, GIF, atau BMP.',
    )
  }
}

async function decodeImageSource(file: File): Promise<DecodedImageSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, targetWidth, targetHeight) => {
          ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight)
        },
        cleanup: () => {
          bitmap.close()
        },
      }
    } catch {
      // Fallback to HTMLImageElement decoding below for edge formats/environments.
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () =>
        reject(new Error('File gambar tidak dapat dibaca oleh browser.'))
      element.src = objectUrl
    })

    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, targetWidth, targetHeight) => {
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
      },
      cleanup: () => {
        URL.revokeObjectURL(objectUrl)
      },
    }
  } catch (error) {
    URL.revokeObjectURL(objectUrl)
    throw error
  }
}

function canvasToWebpBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Browser gagal mengonversi gambar ke format WebP.'))
          return
        }
        if (blob.type !== 'image/webp') {
          reject(
            new Error(
              'Browser tidak mendukung encoding gambar WebP secara lokal.',
            ),
          )
          return
        }
        resolve(blob)
      },
      'image/webp',
      quality,
    )
  })
}

export function formatImageSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.round(kb)} KB`
  return `${(kb / 1024).toFixed(1).replace('.', ',')} MB`
}

/**
 * Mengonversi file gambar apa pun yang didukung browser ke format `.webp`
 * di sisi client sebelum meminta presigned URL dan mengunggah ke storage.
 */
export async function convertImageToWebp(
  file: File,
  options: ConvertToWebpOptions = {},
): Promise<ConvertedWebpResult> {
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH
  const maxHeight = options.maxHeight ?? DEFAULT_MAX_HEIGHT
  const quality = Math.min(1, Math.max(0.1, options.quality ?? DEFAULT_WEBP_QUALITY))
  const maxInputSizeBytes = options.maxInputSizeBytes ?? DEFAULT_MAX_INPUT_BYTES

  validateImageFile(file, maxInputSizeBytes)

  const decoded = await decodeImageSource(file)
  try {
    const { width, height } = computeScaledDimensions(
      decoded.width,
      decoded.height,
      maxWidth,
      maxHeight,
    )

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('Canvas 2D tidak tersedia untuk memproses gambar.')
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    decoded.draw(context, width, height)

    const webpBlob = await canvasToWebpBlob(canvas, quality)
    const webpFile = new File([webpBlob], buildWebpFileName(file.name), {
      type: 'image/webp',
      lastModified: Date.now(),
    })

    return {
      file: webpFile,
      previewUrl: URL.createObjectURL(webpFile),
      originalSizeBytes: file.size,
      convertedSizeBytes: webpFile.size,
      width,
      height,
    }
  } finally {
    decoded.cleanup()
  }
}
