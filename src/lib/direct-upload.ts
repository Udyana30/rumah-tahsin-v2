"use client"

export interface DirectUploadParams {
  file: File
  type: string
  kelas?: string
  kelasSlug?: string
  kelompok?: string
  nama?: string
  nis?: string
  periode?: string | null
  pendaftarId?: string | null
  nomorPendaftaran?: string | null
  timeoutMs?: number
  onProgress?: (percent: number) => void
}

export interface DirectUploadResult {
  id: string
  path: string
  size: number
}

interface SignatureResponse {
  mode: "direct"
  cloudName: string
  apiKey: string
  timestamp: number
  signature: string
  folder: string
  publicId: string
  resourceType: "image" | "raw"
  allowedFormats?: string
  expectedStoragePath: string
  viaPortal: boolean
}

interface CloudinaryUploadResponse {
  public_id: string
  format?: string
  bytes?: number
  resource_type?: string
  secure_url?: string
  error?: { message?: string }
}

const PUBLIC_FALLBACK_TYPES = new Set([
  "pamflet",
  "registration",
  "pendaftaran",
  "payment",
  "pembayaran",
  "portal",
  "bukti-pendaftaran",
  "bukti-spp",
  "spp",
  "lampiran-formulir",
  "attachment",
  "form-attachment",
])

class ClientValidationError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = "ClientValidationError"
    this.status = status
  }
}

async function parseJsonResponseSafe<T>(res: Response): Promise<T | null> {
  try {
    const text = await res.text()
    return text ? (JSON.parse(text) as T) : null
  } catch {
    return null
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function uploadViaXhr(
  url: string,
  formData: FormData,
  timeoutMs: number,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("POST", url)
    xhr.timeout = timeoutMs

    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(99, Math.round((event.loaded / event.total) * 100))
          onProgress(pct)
        }
      }
    }

    xhr.onload = () => {
      let data: CloudinaryUploadResponse | null = null
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        data = null
      }

      if (xhr.status >= 200 && xhr.status < 300 && data?.public_id) {
        if (onProgress) onProgress(100)
        resolve(data)
        return
      }

      const msg = data?.error?.message || `Cloudinary HTTP ${xhr.status}`
      if (xhr.status >= 400 && xhr.status < 500) {
        reject(new ClientValidationError(msg, xhr.status))
      } else {
        reject(new Error(msg))
      }
    }

    xhr.onerror = () => reject(new Error("Koneksi ke server penyimpanan gambar terputus"))
    xhr.ontimeout = () => reject(new Error("Waktu unggah berkas habis (timeout)"))
    xhr.send(formData)
  })
}

async function uploadToCloudinaryWithRetry(
  sig: SignatureResponse,
  file: File,
  timeoutMs: number,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResponse> {
  const uploadUrl = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`
  const fd = new FormData()
  fd.append("file", file)
  fd.append("api_key", sig.apiKey)
  fd.append("timestamp", String(sig.timestamp))
  fd.append("signature", sig.signature)
  fd.append("folder", sig.folder)
  fd.append("public_id", sig.publicId)
  if (sig.allowedFormats) {
    fd.append("allowed_formats", sig.allowedFormats)
  }

  // Cap single direct attempt so blocked/slow mobile networks fall back fast to VPS upload
  const directTimeout = Math.min(timeoutMs, 14_000)
  return uploadViaXhr(uploadUrl, fd, directTimeout, onProgress)
}

async function fallbackServerUpload(
  params: DirectUploadParams,
  timeoutMs: number
): Promise<DirectUploadResult> {
  const fd = new FormData()
  fd.append("file", params.file)
  fd.append("type", params.type)
  if (params.kelas) fd.append("kelas", params.kelas)
  if (params.kelasSlug) fd.append("kelasSlug", params.kelasSlug)
  if (params.kelompok) fd.append("kelompok", params.kelompok)
  if (params.nama) fd.append("nama", params.nama)
  if (params.nis) fd.append("nis", params.nis)
  if (params.periode) fd.append("periode", params.periode)
  if (params.pendaftarId) fd.append("pendaftarId", params.pendaftarId)
  if (params.nomorPendaftaran) fd.append("nomorPendaftaran", params.nomorPendaftaran)

  const endpoint = PUBLIC_FALLBACK_TYPES.has(params.type)
    ? "/api/portal/upload"
    : "/api/files"

  const res = await fetchWithTimeout(
    endpoint,
    { method: "POST", body: fd },
    timeoutMs
  )
  const data = await parseJsonResponseSafe<DirectUploadResult & { detail?: string }>(res)
  if (!res.ok) {
    throw new Error(data?.detail || "Gagal mengunggah berkas ke server")
  }
  if (!data?.path) {
    throw new Error("Server tidak mengembalikan lokasi berkas yang valid")
  }
  if (params.onProgress) params.onProgress(100)
  return data
}

/**
 * Uploads a file directly from browser to Cloudinary using a lightweight VPS signature.
 * Eliminates VPS RAM buffering and falls back cleanly to `/api/portal/upload` only on transient network issues.
 */
export async function uploadFileDirect(
  params: DirectUploadParams
): Promise<DirectUploadResult> {
  const timeoutMs = params.timeoutMs ?? 30_000

  let sig: SignatureResponse
  try {
    const sigRes = await fetchWithTimeout(
      "/api/portal/upload-signature",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: params.file.name,
          contentType: params.file.type || "application/octet-stream",
          size: params.file.size,
          type: params.type,
          kelas: params.kelas,
          kelasSlug: params.kelasSlug,
          kelompok: params.kelompok,
          nama: params.nama,
          nis: params.nis,
          periode: params.periode,
          pendaftarId: params.pendaftarId,
          nomorPendaftaran: params.nomorPendaftaran,
        }),
      },
      8_000
    )

    const sigData = await parseJsonResponseSafe<SignatureResponse & { detail?: string }>(sigRes)
    if (!sigRes.ok) {
      const msg = sigData?.detail || "Gagal mempersiapkan unggahan berkas"
      if (sigRes.status >= 400 && sigRes.status < 500) {
        throw new ClientValidationError(msg, sigRes.status)
      }
      throw new Error(msg)
    }
    if (!sigData) {
      throw new Error("Respons signature upload tidak valid")
    }
    sig = sigData
  } catch (err) {
    if (err instanceof ClientValidationError) {
      throw err
    }
    // Signature endpoint unavailable/5xx — graceful fallback to server upload
    return fallbackServerUpload(params, timeoutMs)
  }

  let cldRes: CloudinaryUploadResponse
  try {
    cldRes = await uploadToCloudinaryWithRetry(
      sig,
      params.file,
      timeoutMs,
      params.onProgress
    )
  } catch (err) {
    if (err instanceof ClientValidationError) {
      throw err
    }
    // Direct Cloudinary upload failed (e.g. client network blocks api.cloudinary.com) — graceful fallback
    return fallbackServerUpload(params, timeoutMs)
  }

  const ext = params.file.name.split(".").pop()?.toLowerCase() || "jpg"
  const actualStoragePath =
    sig.resourceType === "raw"
      ? cldRes.public_id || sig.expectedStoragePath
      : cldRes.public_id
        ? `${cldRes.public_id}.${cldRes.format || ext}`
        : sig.expectedStoragePath

  // Register metadata lightly in DB; never abort if file is already safely stored in Cloudinary
  try {
    const completeRes = await fetchWithTimeout(
      "/api/portal/upload-complete",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storagePath: actualStoragePath,
          originalFilename: params.file.name,
          contentType: params.file.type || "application/octet-stream",
          size: cldRes.bytes || params.file.size,
          viaPortal: sig.viaPortal,
        }),
      },
      8_000
    )

    if (completeRes.ok) {
      return (await completeRes.json()) as DirectUploadResult
    }
  } catch {
    // Soft-fail metadata persistence so registrant/SPP flow continues uninterrupted
  }

  return {
    id: "",
    path: actualStoragePath,
    size: cldRes.bytes || params.file.size,
  }
}
