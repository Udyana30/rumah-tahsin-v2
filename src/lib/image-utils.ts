export interface ImageUrlOptions {
  timestamp?: string | number
  /** Optional max width for Cloudinary delivery optimization (ignored for PDFs/non-images) */
  width?: number
  /** Disable f_auto,q_auto delivery transforms if raw original asset is explicitly needed */
  rawOriginal?: boolean
}

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif"])

/**
 * Extracts a clean relative storage path if the input uses `/api/files/...` or a Cloudinary upload URL.
 */
export function stripApiFilesPrefix(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim()
  if (trimmed.startsWith("/api/files/")) {
    return trimmed.slice("/api/files/".length).replace(/^\/+/, "")
  }
  return trimmed
}

/**
 * Injects Cloudinary automatic format/quality/width optimizations (`f_auto,q_auto,c_limit`)
 * into an `/image/upload/` URL when no transformation segment is already present.
 */
function applyCloudinaryOptimization(
  url: string,
  options?: { width?: number; rawOriginal?: boolean }
): string {
  if (options?.rawOriginal) return url
  if (!url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) {
    return url
  }

  const marker = "/image/upload/"
  const idx = url.indexOf(marker)
  if (idx === -1) return url

  const before = url.slice(0, idx + marker.length)
  const after = url.slice(idx + marker.length)

  // Skip if transformation params are already injected (first segment contains comma or known transform prefix, not v123/sim-rumah-tahsin)
  const firstSegment = after.split("/")[0] || ""
  if (firstSegment.includes(",") || /^(f_|q_|w_|h_|c_)/.test(firstSegment)) {
    return url
  }

  const transforms = ["f_auto", "q_auto"]
  if (options?.width && options.width > 0) {
    transforms.push(`w_${Math.round(options.width)}`, "c_limit")
  }

  return `${before}${transforms.join(",")}/${after}`
}

/**
 * Single Source of Truth (SSOT) for resolving stored media paths or URLs into fast,
 * CDN-backed delivery URLs for images and documents.
 */
export function resolveImageUrl(
  pathOrUrl: string | null | undefined,
  timestampOrOptions?: string | number | ImageUrlOptions
): string {
  if (!pathOrUrl) return ""

  const trimmed = pathOrUrl.trim()
  if (!trimmed) return ""

  // Local blob object URLs or data URIs — return untouched
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return trimmed
  }

  const opts: ImageUrlOptions =
    typeof timestampOrOptions === "object" && timestampOrOptions !== null
      ? timestampOrOptions
      : { timestamp: timestampOrOptions }

  // Preserve static local public assets (e.g. "/RTA.webp") that are not "/api/files/..."
  if (trimmed.startsWith("/") && !trimmed.startsWith("/api/files/")) {
    return trimmed
  }

  const normalized = stripApiFilesPrefix(trimmed)
  let resolvedUrl = ""

  if (normalized.startsWith("http://") || normalized.startsWith("https://")) {
    resolvedUrl = applyCloudinaryOptimization(normalized, opts)
  } else {
    const cloudName =
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME

    if (!cloudName) {
      resolvedUrl = `/api/files/${normalized.replace(/^\/+/, "")}`
    } else {
      const cleanPath = normalized.replace(/^\/+/, "")
      const ext = cleanPath.split(".").pop()?.split("?")[0]?.toLowerCase() || ""
      const isPdf = ext === "pdf"
      const resourceType = isPdf ? "raw" : "image"

      const baseUrl = `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${cleanPath}`
      resolvedUrl =
        !isPdf && (IMAGE_EXTENSIONS.has(ext) || !ext)
          ? applyCloudinaryOptimization(baseUrl, opts)
          : baseUrl
    }
  }

  if (opts.timestamp) {
    const separator = resolvedUrl.includes("?") ? "&" : "?"
    return `${resolvedUrl}${separator}t=${opts.timestamp}`
  }

  return resolvedUrl
}
