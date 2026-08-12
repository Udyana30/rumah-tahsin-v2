import { prisma } from "@/lib/prisma"
import { cloudinary } from "@/lib/cloudinary"
import { randomUUID } from "crypto"

function formatNomorFolder(nomorPendaftaran?: string | null, id?: string, createdAt?: Date | string | null): string {
  if (nomorPendaftaran && nomorPendaftaran.trim()) {
    return nomorPendaftaran
  }
  const dStr = createdAt ? new Date(createdAt).toISOString().slice(0, 10).replace(/-/g, "") : new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const suffix = (id || "XXXX").replace(/-/g, "").slice(0, 4).toUpperCase()
  return `PD-${dStr}-${suffix}`
}

// Helper function to upload buffer to Cloudinary
const uploadToCloudinary = (
  buffer: Buffer,
  folder: string,
  filename: string,
  resourceType: "image" | "raw" | "auto" = "auto"
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        public_id: filename,
        resource_type: resourceType
      },
      (error, result) => {
        if (error) return reject(error)
        if (!result) return reject(new Error("Upload failed, no result from Cloudinary"))
        resolve(result.secure_url)
      }
    )
    uploadStream.end(buffer)
  })
}

export class UploadService {
  static allowedExtensions = ["jpg", "jpeg", "png", "webp", "gif", "pdf"]

  static validateFile(filename: string, size: number) {
    const ext = filename.split(".").pop()?.toLowerCase() || ""
    if (!this.allowedExtensions.includes(ext)) {
      throw new Error("Format file tidak diizinkan. Hanya menerima JPG, JPEG, PNG, WEBP, GIF, dan PDF.")
    }
    if (size > 5 * 1024 * 1024) {
      throw new Error("File terlalu besar (maksimal 5MB)")
    }
    return ext
  }

  static async uploadFile(params: {
    fileBuffer: Buffer
    filename: string
    contentType: string
    size: number
    uploaderEmail?: string
  }) {
    const ext = this.validateFile(params.filename, params.size)
    const uuid = randomUUID()
    
    // Structure: APP_NAME/uploads/uploaderEmail/uuid
    const folder = `sim-rumah-tahsin/uploads/${params.uploaderEmail ? params.uploaderEmail.replace(/[^a-zA-Z0-9]/g, "_") : "anonymous"}`
    const publicId = uuid
    const storagePath = `${folder}/${publicId}.${ext}`
    
    const resourceType = ext === "pdf" ? "raw" : "image"
    await uploadToCloudinary(params.fileBuffer, folder, publicId, resourceType)

    // Save metadata to database
    const mediaFile = await prisma.mediaFile.create({
      data: {
        id: randomUUID(),
        storagePath,
        originalFilename: params.filename,
        contentType: params.contentType,
        size: params.size,
        uploaderEmail: params.uploaderEmail || null,
        viaPortal: false
      }
    })

    return {
      id: mediaFile.id,
      path: mediaFile.storagePath,
      size: mediaFile.size
    }
  }

  static async uploadPublicFile(params: {
    fileBuffer: Buffer
    filename: string
    contentType: string
    size: number
    type?: string // portal, pamflet, etc
    kelasSlug?: string
    kelasName?: string
    kelompokName?: string
    siswaName?: string
    periodeName?: string
    registrantId?: string
    siswaId?: string
    identifier?: string
  }) {
    const ext = this.validateFile(params.filename, params.size)
    const uuid = randomUUID()

    const slugifyFolder = (str: string) =>
      str
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/[\s_]+/g, "-")
        .replace(/^-+|-+$/g, "") || "umum"

    let folder = "sim-rumah-tahsin/portal"
    if (params.type === "pamflet") {
      folder = params.kelasSlug 
        ? `sim-rumah-tahsin/pamflet/${slugifyFolder(params.kelasSlug)}`
        : "sim-rumah-tahsin/pamflet/umum"
    } else if (params.type === "lampiran-formulir" || params.type === "attachment" || params.type === "form-attachment") {
      let klsName = params.kelasName || params.kelasSlug
      let prdName = params.periodeName
      let regIdToUse = params.registrantId || params.identifier

      if (regIdToUse) {
        const pendaftar = await prisma.pendaftarDinamis.findFirst({
          where: {
            OR: [
              { id: regIdToUse },
              { nomorPendaftaran: regIdToUse }
            ]
          },
          include: { kelas: true, periode: true }
        })
        if (pendaftar) {
          if (!klsName) klsName = pendaftar.kelas?.nama || pendaftar.kelas?.slug
          if (!prdName) prdName = pendaftar.periode?.nama
          regIdToUse = formatNomorFolder(pendaftar.nomorPendaftaran, pendaftar.id, pendaftar.createdAt)
        } else if (/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-/.test(regIdToUse)) {
          regIdToUse = formatNomorFolder(null, regIdToUse, new Date())
        }
      }

      if (!prdName) {
        const activePeriode = await prisma.periodePendaftaran.findFirst({
          where: { aktif: true }
        })
        prdName = activePeriode?.nama
      }

      if (!prdName) {
        const latestPeriode = await prisma.periodePendaftaran.findFirst({
          orderBy: { createdAt: "desc" }
        })
        prdName = latestPeriode?.nama
      }

      if (!prdName) {
        prdName = new Date().getFullYear().toString()
      }

      const kls = slugifyFolder(klsName || "kelas")
      const prd = slugifyFolder(prdName)
      const regSlug = slugifyFolder(regIdToUse || "pendaftar-baru")
      folder = `sim-rumah-tahsin/pendaftaran/${kls}/${prd}/${regSlug}/lampiran-formulir`
    } else if (params.type === "registration" || params.type === "pendaftaran" || params.type === "bukti-pendaftaran") {
      let klsName = params.kelasName || params.kelasSlug
      let prdName = params.periodeName
      let regIdToUse = params.registrantId || params.identifier

      if (regIdToUse) {
        const pendaftar = await prisma.pendaftarDinamis.findFirst({
          where: {
            OR: [
              { id: regIdToUse },
              { nomorPendaftaran: regIdToUse }
            ]
          },
          include: { kelas: true, periode: true }
        })
        if (pendaftar) {
          if (!klsName) klsName = pendaftar.kelas?.nama || pendaftar.kelas?.slug
          if (!prdName) prdName = pendaftar.periode?.nama
          regIdToUse = formatNomorFolder(pendaftar.nomorPendaftaran, pendaftar.id, pendaftar.createdAt)
        } else {
          throw new Error("Data pendaftaran Anda tidak ditemukan atau telah dihapus oleh admin.")
        }
      } else {
        throw new Error("ID Pendaftar wajib disertakan untuk mengunggah bukti pembayaran.")
      }

      if (!prdName) {
        const activePeriode = await prisma.periodePendaftaran.findFirst({
          where: { aktif: true }
        })
        prdName = activePeriode?.nama
      }

      if (!prdName) {
        const latestPeriode = await prisma.periodePendaftaran.findFirst({
          orderBy: { createdAt: "desc" }
        })
        prdName = latestPeriode?.nama
      }

      if (!prdName) {
        prdName = new Date().getFullYear().toString()
      }

      const kls = slugifyFolder(klsName || "kelas")
      const prd = slugifyFolder(prdName)
      const regSlug = slugifyFolder(regIdToUse || "pendaftar-baru")
      folder = `sim-rumah-tahsin/pendaftaran/${kls}/${prd}/${regSlug}/bukti-pembayaran`
    } else if (params.type === "payment" || params.type === "pembayaran" || params.type === "bukti-spp" || params.type === "spp") {
      if (params.kelasName && params.kelompokName && params.siswaName) {
        const kls = slugifyFolder(params.kelasName)
        const klp = slugifyFolder(params.kelompokName)
        const ssw = slugifyFolder(params.siswaName)
        folder = `sim-rumah-tahsin/bukti-spp/${kls}/${klp}/${ssw}`
      } else {
        const id = params.siswaId || params.identifier || "umum"
        folder = `sim-rumah-tahsin/bukti-spp/${slugifyFolder(id)}`
      }
    }

    const publicId = uuid
    const storagePath = `${folder}/${publicId}.${ext}`

    const resourceType = ext === "pdf" ? "raw" : "image"
    await uploadToCloudinary(params.fileBuffer, folder, publicId, resourceType)

    const mediaFile = await prisma.mediaFile.create({
      data: {
        id: randomUUID(),
        storagePath,
        originalFilename: params.filename,
        contentType: params.contentType,
        size: params.size,
        viaPortal: true
      }
    })

    return {
      id: mediaFile.id,
      path: mediaFile.storagePath,
      size: mediaFile.size
    }
  }

  static async deleteFile(storagePath: string) {
    if (!storagePath || typeof storagePath !== "string") {
      return { ok: true }
    }

    // Clean storagePath if a full URL was provided
    let cleanPath = storagePath.trim()
    if (cleanPath.startsWith("http://") || cleanPath.startsWith("https://")) {
      const uploadIdx = cleanPath.indexOf("/upload/")
      if (uploadIdx !== -1) {
        cleanPath = cleanPath.slice(uploadIdx + 8).replace(/^v\d+\//, "")
      }
    } else if (cleanPath.startsWith("/api/files/")) {
      cleanPath = cleanPath.replace("/api/files/", "")
    }

    if (!cleanPath) {
      return { ok: true }
    }

    // Extract public_id from cleanPath (remove extension)
    const parts = cleanPath.split(".")
    parts.pop() // remove extension
    const publicId = parts.join(".")
    
    const ext = cleanPath.split(".").pop()?.toLowerCase() || ""
    const resourceType = ext === "pdf" ? "raw" : "image"

    try {
      if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
        await cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
      }
    } catch (e) {
      console.error("Cloudinary deletion error, continuing database cleanup:", e)
    }

    try {
      await prisma.mediaFile.deleteMany({
        where: { storagePath: cleanPath }
      })
    } catch (e) {
      // Ignore if record already absent
    }

    return { ok: true }
  }

  static getCloudinaryUrl(storagePath: string, contentType: string): string {
    const ext = storagePath.split(".").pop()?.toLowerCase() || ""
    const resourceType = ext === "pdf" ? "raw" : "image"
    return `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload/${storagePath}`
  }
}
