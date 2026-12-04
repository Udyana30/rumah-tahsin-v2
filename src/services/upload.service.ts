import { prisma } from "@/lib/prisma"
import { cloudinary } from "@/lib/cloudinary"
import { randomUUID } from "crypto"

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export const PUBLIC_UPLOAD_TYPES = new Set([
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

export interface UploadMetadataParams {
  filename: string
  contentType: string
  size: number
  type?: string
  kelasSlug?: string
  kelasName?: string
  kelompokName?: string
  siswaName?: string
  periodeName?: string
  registrantId?: string
  siswaId?: string
  identifier?: string
  uploaderEmail?: string
}

interface ResolvedUploadTarget {
  folder: string
  ext: string
  resourceType: "image" | "raw"
  publicId: string
  expectedStoragePath: string
  viaPortal: boolean
}

function formatNomorFolder(
  nomorPendaftaran?: string | null,
  id?: string,
  createdAt?: Date | string | null
): string {
  if (nomorPendaftaran && nomorPendaftaran.trim()) {
    return nomorPendaftaran
  }
  const dStr = createdAt
    ? new Date(createdAt).toISOString().slice(0, 10).replace(/-/g, "")
    : new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const suffix = (id || "XXXX").replace(/-/g, "").slice(0, 4).toUpperCase()
  return `PD-${dStr}-${suffix}`
}

function slugifyFolder(str: string): string {
  return (
    str
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/[\s_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "umum"
  )
}

async function resolveActivePeriodeName(explicitPeriode?: string): Promise<string> {
  if (explicitPeriode && explicitPeriode.trim()) {
    return explicitPeriode
  }

  const activePeriode = await prisma.periodePendaftaran.findFirst({
    where: { aktif: true },
    select: { nama: true },
  })
  if (activePeriode?.nama) return activePeriode.nama

  const latestPeriode = await prisma.periodePendaftaran.findFirst({
    orderBy: { createdAt: "desc" },
    select: { nama: true },
  })
  if (latestPeriode?.nama) return latestPeriode.nama

  return new Date().getFullYear().toString()
}

async function resolveRegistrantFolderParts(params: {
  registrantId?: string
  kelasName?: string
  periodeName?: string
  requireExisting: boolean
}): Promise<{ kls: string; prd: string; regSlug: string }> {
  let klsName = params.kelasName
  let prdName = params.periodeName
  let regIdToUse = params.registrantId

  if (regIdToUse) {
    const pendaftar = await prisma.pendaftarDinamis.findFirst({
      where: {
        OR: [{ id: regIdToUse }, { nomorPendaftaran: regIdToUse }],
      },
      include: { kelas: true, periode: true },
    })

    if (pendaftar) {
      if (!klsName) klsName = pendaftar.kelas?.nama || pendaftar.kelas?.slug
      if (!prdName) prdName = pendaftar.periode?.nama
      regIdToUse = formatNomorFolder(
        pendaftar.nomorPendaftaran,
        pendaftar.id,
        pendaftar.createdAt
      )
    } else if (params.requireExisting) {
      throw new Error(
        "Data pendaftaran Anda tidak ditemukan atau telah dihapus oleh admin."
      )
    } else if (/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-/.test(regIdToUse)) {
      regIdToUse = formatNomorFolder(null, regIdToUse, new Date())
    }
  } else if (params.requireExisting) {
    throw new Error(
      "ID Pendaftar wajib disertakan untuk mengunggah bukti pembayaran."
    )
  }

  const resolvedPeriode = await resolveActivePeriodeName(prdName)

  return {
    kls: slugifyFolder(klsName || "kelas"),
    prd: slugifyFolder(resolvedPeriode),
    regSlug: slugifyFolder(regIdToUse || "pendaftar-baru"),
  }
}

async function resolvePublicFolder(params: UploadMetadataParams): Promise<string> {
  const type = params.type || "portal"

  if (type === "pamflet") {
    return params.kelasSlug
      ? `sim-rumah-tahsin/pamflet/${slugifyFolder(params.kelasSlug)}`
      : "sim-rumah-tahsin/pamflet/umum"
  }

  if (
    type === "lampiran-formulir" ||
    type === "attachment" ||
    type === "form-attachment"
  ) {
    const { kls, prd, regSlug } = await resolveRegistrantFolderParts({
      registrantId: params.registrantId || params.identifier,
      kelasName: params.kelasName || params.kelasSlug,
      periodeName: params.periodeName,
      requireExisting: false,
    })
    return `sim-rumah-tahsin/pendaftaran/${kls}/${prd}/${regSlug}/lampiran-formulir`
  }

  if (
    type === "registration" ||
    type === "pendaftaran" ||
    type === "bukti-pendaftaran"
  ) {
    const { kls, prd, regSlug } = await resolveRegistrantFolderParts({
      registrantId: params.registrantId || params.identifier,
      kelasName: params.kelasName || params.kelasSlug,
      periodeName: params.periodeName,
      requireExisting: true,
    })
    return `sim-rumah-tahsin/pendaftaran/${kls}/${prd}/${regSlug}/bukti-pembayaran`
  }

  if (
    type === "payment" ||
    type === "pembayaran" ||
    type === "bukti-spp" ||
    type === "spp"
  ) {
    if (params.kelasName && params.kelompokName && params.siswaName) {
      const kls = slugifyFolder(params.kelasName)
      const klp = slugifyFolder(params.kelompokName)
      const ssw = slugifyFolder(params.siswaName)
      return `sim-rumah-tahsin/bukti-spp/${kls}/${klp}/${ssw}`
    }
    const id = params.siswaId || params.identifier || "umum"
    return `sim-rumah-tahsin/bukti-spp/${slugifyFolder(id)}`
  }

  return "sim-rumah-tahsin/portal"
}

const uploadToCloudinary = (
  buffer: Buffer,
  folder: string,
  publicId: string,
  resourceType: "image" | "raw" = "image"
): Promise<{ secureUrl: string; publicId: string; format?: string; resourceType: string }> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) return reject(error)
        if (!result) return reject(new Error("Upload failed, no result from Cloudinary"))
        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          resourceType: result.resource_type,
        })
      }
    )
    uploadStream.end(buffer)
  })
}

export class UploadService {
  static allowedExtensions = ["jpg", "jpeg", "png", "webp", "gif", "heic", "heif", "jfif", "pdf"]

  static isPublicUploadType(type?: string | null): boolean {
    return Boolean(type && PUBLIC_UPLOAD_TYPES.has(type))
  }

  static validateFile(filename: string, size: number) {
    const ext = filename.includes(".") ? filename.split(".").pop()?.toLowerCase() || "" : ""
    if (!this.allowedExtensions.includes(ext)) {
      throw new Error(
        "Format file tidak diizinkan. Hanya menerima JPG, JPEG, PNG, WEBP, GIF, HEIC, dan PDF."
      )
    }
    if (size > MAX_UPLOAD_SIZE_BYTES) {
      throw new Error("File terlalu besar (maksimal 5MB)")
    }
    return ext
  }

  static async resolveUploadTarget(params: UploadMetadataParams): Promise<ResolvedUploadTarget> {
    const ext = this.validateFile(params.filename, params.size)
    const uuid = randomUUID()
    const isPublic = this.isPublicUploadType(params.type)

    const folder = isPublic
      ? await resolvePublicFolder(params)
      : `sim-rumah-tahsin/uploads/${
          params.uploaderEmail
            ? params.uploaderEmail.replace(/[^a-zA-Z0-9]/g, "_")
            : "anonymous"
        }`

    const resourceType: "image" | "raw" = ext === "pdf" ? "raw" : "image"
    const publicId = resourceType === "raw" ? `${uuid}.pdf` : uuid
    const expectedStoragePath =
      resourceType === "raw" ? `${folder}/${publicId}` : `${folder}/${uuid}.${ext}`

    return {
      folder,
      ext,
      resourceType,
      publicId,
      expectedStoragePath,
      viaPortal: isPublic,
    }
  }

  /**
   * Generates short-lived Cloudinary upload signature so the client browser uploads
   * directly to Cloudinary CDN without buffering file bytes in VPS memory.
   */
  static async createUploadSignature(params: UploadMetadataParams) {
    const cloudName =
      process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    const apiKey = process.env.CLOUDINARY_API_KEY
    const apiSecret = process.env.CLOUDINARY_API_SECRET

    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error("Konfigurasi Cloudinary server belum lengkap")
    }

    const target = await this.resolveUploadTarget(params)
    const timestamp = Math.floor(Date.now() / 1000)

    const paramsToSign: Record<string, string | number> = {
      folder: target.folder,
      public_id: target.publicId,
      timestamp,
    }

    if (target.resourceType === "image") {
      paramsToSign.allowed_formats = "jpg,jpeg,png,webp,gif,heic,heif,jfif"
    }

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret)

    return {
      mode: "direct" as const,
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder: target.folder,
      publicId: target.publicId,
      resourceType: target.resourceType,
      allowedFormats: target.resourceType === "image" ? "jpg,jpeg,png,webp,gif,heic,heif,jfif" : undefined,
      expectedStoragePath: target.expectedStoragePath,
      viaPortal: target.viaPortal,
    }
  }

  static async registerMediaRecord(params: {
    storagePath: string
    originalFilename: string
    contentType: string
    size: number
    uploaderEmail?: string
    viaPortal: boolean
  }) {
    const cleanPath = params.storagePath.trim().replace(/^\/+/, "")
    if (
      !cleanPath.startsWith("sim-rumah-tahsin/") ||
      cleanPath.includes("..") ||
      cleanPath.includes("\\")
    ) {
      throw new Error("Path penyimpanan media tidak valid")
    }

    const mediaFile = await prisma.mediaFile.upsert({
      where: { storagePath: cleanPath },
      update: {
        originalFilename: params.originalFilename,
        contentType: params.contentType || "application/octet-stream",
        size: params.size,
        isDeleted: false,
      },
      create: {
        id: randomUUID(),
        storagePath: cleanPath,
        originalFilename: params.originalFilename,
        contentType: params.contentType || "application/octet-stream",
        size: params.size,
        uploaderEmail: params.uploaderEmail || null,
        viaPortal: params.viaPortal,
      },
    })

    return {
      id: mediaFile.id,
      path: mediaFile.storagePath,
      size: mediaFile.size,
    }
  }

  static async uploadFile(params: {
    fileBuffer: Buffer
    filename: string
    contentType: string
    size: number
    uploaderEmail?: string
  }) {
    const target = await this.resolveUploadTarget({
      filename: params.filename,
      contentType: params.contentType,
      size: params.size,
      uploaderEmail: params.uploaderEmail,
    })

    const uploaded = await uploadToCloudinary(
      params.fileBuffer,
      target.folder,
      target.publicId,
      target.resourceType
    )

    const actualStoragePath =
      target.resourceType === "raw"
        ? uploaded.publicId
        : `${uploaded.publicId}.${uploaded.format || target.ext}`

    return this.registerMediaRecord({
      storagePath: actualStoragePath,
      originalFilename: params.filename,
      contentType: params.contentType,
      size: params.size,
      uploaderEmail: params.uploaderEmail,
      viaPortal: false,
    })
  }

  static async uploadPublicFile(params: {
    fileBuffer: Buffer
    filename: string
    contentType: string
    size: number
    type?: string
    kelasSlug?: string
    kelasName?: string
    kelompokName?: string
    siswaName?: string
    periodeName?: string
    registrantId?: string
    siswaId?: string
    identifier?: string
  }) {
    const target = await this.resolveUploadTarget({
      ...params,
      type: params.type || "portal",
    })

    const uploaded = await uploadToCloudinary(
      params.fileBuffer,
      target.folder,
      target.publicId,
      target.resourceType
    )

    const actualStoragePath =
      target.resourceType === "raw"
        ? uploaded.publicId
        : `${uploaded.publicId}.${uploaded.format || target.ext}`

    return this.registerMediaRecord({
      storagePath: actualStoragePath,
      originalFilename: params.filename,
      contentType: params.contentType,
      size: params.size,
      viaPortal: true,
    })
  }

  static async deleteFile(storagePath: string) {
    if (!storagePath || typeof storagePath !== "string") {
      return { ok: true }
    }

    let cleanPath = storagePath.trim()
    if (cleanPath.startsWith("http://") || cleanPath.startsWith("https://")) {
      const uploadIdx = cleanPath.indexOf("/upload/")
      if (uploadIdx !== -1) {
        let afterUpload = cleanPath.slice(uploadIdx + 8)
        // Strip optional Cloudinary transform segment (e.g. f_auto,q_auto/ or w_700,c_limit/)
        const firstSeg = afterUpload.split("/")[0] || ""
        if (firstSeg.includes(",") || /^(f_|q_|w_|h_|c_)/.test(firstSeg)) {
          afterUpload = afterUpload.slice(firstSeg.length + 1)
        }
        cleanPath = afterUpload.replace(/^v\d+\//, "")
      }
    } else if (cleanPath.startsWith("/api/files/")) {
      cleanPath = cleanPath.replace("/api/files/", "")
    }

    if (!cleanPath) {
      return { ok: true }
    }

    const parts = cleanPath.split(".")
    parts.pop()
    const publicId = parts.join(".")

    const ext = cleanPath.split(".").pop()?.toLowerCase() || ""
    const resourceType = ext === "pdf" ? "raw" : "image"

    try {
      if (
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
      ) {
        if (resourceType === "raw") {
          const res = await cloudinary.uploader.destroy(cleanPath, { resource_type: "raw" })
          if (res?.result === "not found" && publicId) {
            await cloudinary.uploader.destroy(publicId, { resource_type: "raw" })
          }
        } else {
          await cloudinary.uploader.destroy(publicId, { resource_type: "image" })
        }
      }
    } catch (e) {
      console.error("Cloudinary deletion error, continuing database cleanup:", e)
    }

    try {
      await prisma.mediaFile.deleteMany({
        where: { storagePath: cleanPath },
      })
    } catch {
      // Ignore if record already absent
    }

    return { ok: true }
  }

  static getCloudinaryUrl(storagePath: string): string {
    const cloudName =
      process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    const ext = storagePath.split(".").pop()?.toLowerCase() || ""
    const resourceType = ext === "pdf" ? "raw" : "image"
    return `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${storagePath}`
  }
}
