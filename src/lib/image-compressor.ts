export interface CompressImageOptions {
  maxDimension?: number
  initialQuality?: number
  minQuality?: number
  timeoutMs?: number
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/webp": "webp",
  "image/png": "png",
  "image/x-png": "png",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
}

const VALID_IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "heic",
  "heif",
  "jfif",
])

function replaceFileExtension(filename: string, mimeType: string): string {
  const targetExt = MIME_TO_EXT[mimeType.toLowerCase()] || "jpg"
  const base = (filename.includes(".") ? filename.replace(/\.[^.]+$/, "") : filename).trim() || "image"
  return `${base}.${targetExt}`
}

/**
 * Memastikan file gambar selalu memiliki ekstensi nama file yang valid sesuai MIME type,
 * termasuk untuk file kecil (<= 300KB) yang tidak melewati proses kompresi atau file dari WebView/clipboard.
 */
export function ensureImageFileExtension(file: File): File {
  const mime = (file.type || "").toLowerCase()
  const hasDot = file.name.includes(".")
  const currentExt = hasDot ? file.name.split(".").pop()?.toLowerCase() || "" : ""

  if (hasDot && VALID_IMAGE_EXTENSIONS.has(currentExt)) {
    return file
  }

  const targetExt = MIME_TO_EXT[mime] || (mime.startsWith("image/") ? "jpg" : "")
  if (!targetExt) {
    return file
  }

  const base = (hasDot ? file.name.replace(/\.[^.]+$/, "") : file.name).trim() || "bukti-transfer"
  const normalizedName = `${base}.${targetExt}`

  return new File([file], normalizedName, {
    type: file.type || `image/${targetExt === "jpg" ? "jpeg" : targetExt}`,
    lastModified: file.lastModified || Date.now(),
  })
}

function renderAndCompress(
  img: CanvasImageSource,
  targetWidth: number,
  targetHeight: number,
  mimeType: string,
  initialQuality: number,
  minQuality: number,
  maxSizeBytes: number,
  originalName: string
): Promise<File | null> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas")
    canvas.width = targetWidth
    canvas.height = targetHeight

    const ctx = canvas.getContext("2d")
    if (!ctx) {
      resolve(null)
      return
    }

    // Fill white background before JPEG export so transparent PNGs don't turn black
    if (mimeType === "image/jpeg") {
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, targetWidth, targetHeight)
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

    let quality = initialQuality

    const attempt = () => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(null)
            return
          }

          if (blob.size <= maxSizeBytes || quality <= minQuality) {
            const finalMime = blob.type || mimeType
            const outputName = replaceFileExtension(originalName, finalMime)
            resolve(
              new File([blob], outputName, {
                type: finalMime,
                lastModified: Date.now(),
              })
            )
            return
          }

          quality = Math.max(minQuality, Number((quality - 0.12).toFixed(2)))
          attempt()
        },
        mimeType,
        quality
      )
    }

    attempt()
  })
}

/**
 * Client-side image compression helper using HTML5 Canvas API + Object URLs.
 * Downscales large phone camera images and compresses iteratively to <= maxSizeBytes
 * without inflating memory via base64 DataURLs.
 */
export async function compressImageFile(
  file: File,
  maxSizeBytes: number,
  options?: CompressImageOptions
): Promise<File> {
  const isImageByMime = file.type.startsWith("image/")
  const isImageByExt =
    !file.type && /\.(jpe?g|png|webp|bmp|heic|heif|jfif)$/i.test(file.name)
  if (
    (!isImageByMime && !isImageByExt) ||
    file.type === "image/gif" ||
    file.type === "image/svg+xml"
  ) {
    return file
  }
  if (file.size <= maxSizeBytes) {
    return file
  }

  const maxDimension = options?.maxDimension ?? 1280
  const initialQuality = options?.initialQuality ?? 0.84
  const minQuality = options?.minQuality ?? 0.38
  const timeoutMs = options?.timeoutMs ?? 8_000

  return new Promise((resolve) => {
    let settled = false
    let objectUrl: string | null = null
    let activeBitmap: ImageBitmap | null = null

    const finish = (result: File) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (activeBitmap) {
        try {
          activeBitmap.close()
        } catch {}
        activeBitmap = null
      }
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
        objectUrl = null
      }
      resolve(result)
    }

    const timer = setTimeout(() => {
      finish(file)
    }, timeoutMs)

    const compressSource = async (
      source: CanvasImageSource,
      srcWidth: number,
      srcHeight: number
    ) => {
      let width = srcWidth
      let height = srcHeight

      if (width <= 0 || height <= 0) {
        finish(file)
        return
      }

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width)
          width = maxDimension
        } else {
          width = Math.round((width * maxDimension) / height)
          height = maxDimension
        }
      }

      // Convert PNG/BMP/HEIC-decoded images to JPEG for strong compression
      const mimeType =
        file.type === "image/webp" ? "image/webp" : "image/jpeg"

      let result = await renderAndCompress(
        source,
        width,
        height,
        mimeType,
        initialQuality,
        minQuality,
        maxSizeBytes,
        file.name
      )

      // Second pass downscale if image is still noticeably above target size
      if (
        result &&
        result.size > maxSizeBytes &&
        (width > 960 || height > 960)
      ) {
        const fallbackMax = 960
        const scale = fallbackMax / Math.max(width, height)
        const smaller = await renderAndCompress(
          source,
          Math.round(width * scale),
          Math.round(height * scale),
          mimeType,
          0.72,
          0.35,
          maxSizeBytes,
          file.name
        )
        if (smaller && smaller.size < result.size) {
          result = smaller
        }
      }

      if (result && result.size < file.size) {
        finish(result)
      } else {
        finish(file)
      }
    }

    const runWithHtmlImage = () => {
      objectUrl = URL.createObjectURL(file)
      const img = new Image()
      img.onload = async () => {
        try {
          await compressSource(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height
          )
        } catch {
          finish(file)
        }
      }
      img.onerror = () => finish(file)
      img.src = objectUrl
    }

    // Prefer createImageBitmap (memory-safe & EXIF-aware on modern Android/iOS browsers)
    if (typeof createImageBitmap === "function") {
      createImageBitmap(file)
        .then(async (bitmap) => {
          if (settled) {
            try {
              bitmap.close()
            } catch {}
            return
          }
          activeBitmap = bitmap
          await compressSource(bitmap, bitmap.width, bitmap.height)
        })
        .catch(() => {
          if (!settled) runWithHtmlImage()
        })
    } else {
      runWithHtmlImage()
    }
  })
}
