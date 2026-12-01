export interface CompressImageOptions {
  maxDimension?: number
  initialQuality?: number
  minQuality?: number
  timeoutMs?: number
}

function replaceFileExtension(filename: string, mimeType: string): string {
  const extMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/png": "png",
  }
  const targetExt = extMap[mimeType] || "jpg"
  const base = filename.replace(/\.[^.]+$/, "") || "image"
  return `${base}.${targetExt}`
}

function renderAndCompress(
  img: HTMLImageElement,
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
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return file
  }
  if (file.size <= maxSizeBytes) {
    return file
  }

  const maxDimension = options?.maxDimension ?? 1280
  const initialQuality = options?.initialQuality ?? 0.84
  const minQuality = options?.minQuality ?? 0.38
  const timeoutMs = options?.timeoutMs ?? 15_000

  return new Promise((resolve) => {
    let settled = false
    const objectUrl = URL.createObjectURL(file)

    const finish = (result: File) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      URL.revokeObjectURL(objectUrl)
      resolve(result)
    }

    const timer = setTimeout(() => {
      finish(file)
    }, timeoutMs)

    const img = new Image()

    img.onload = async () => {
      try {
        let width = img.naturalWidth || img.width
        let height = img.naturalHeight || img.height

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
          img,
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
            img,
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
      } catch {
        finish(file)
      }
    }

    img.onerror = () => finish(file)
    img.src = objectUrl
  })
}
