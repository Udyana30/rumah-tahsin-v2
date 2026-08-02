export function resolveImageUrl(pathOrUrl: string, timestamp?: string | number): string {
  if (!pathOrUrl) return ""
  
  // Local blob object URL created by browser (URL.createObjectURL) — return as-is without query params
  if (pathOrUrl.startsWith("blob:")) {
    return pathOrUrl
  }

  let resolvedUrl = ""
  // Already a full HTTP/HTTPS URL — return as-is
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    resolvedUrl = pathOrUrl
  } else {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME
    if (!cloudName) {
      // Graceful fallback: use the server proxy route
      resolvedUrl = `/api/files/${pathOrUrl}`
    } else {
      const ext = pathOrUrl.split(".").pop()?.toLowerCase() || ""
      const resourceType = ext === "pdf" ? "raw" : "image"
      resolvedUrl = `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${pathOrUrl}`
    }
  }

  if (timestamp) {
    const separator = resolvedUrl.includes("?") ? "&" : "?"
    return `${resolvedUrl}${separator}t=${timestamp}`
  }
  return resolvedUrl
}
