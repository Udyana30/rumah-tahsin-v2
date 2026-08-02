import { prisma } from "@/lib/prisma"
import { cloudinary } from "@/lib/cloudinary"
import { randomUUID } from "crypto"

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
    } else if (params.type === "registration" || params.type === "pendaftaran" || params.type === "bukti-pendaftaran") {
      let klsName = params.kelasName || params.kelasSlug
      let prdName = params.periodeName

      // If registrantId or identifier is provided, fetch pendaftar details from DB
      if ((!klsName || !prdName) && (params.registrantId || params.identifier)) {
        const regId = params.registrantId || params.identifier
        const pendaftar = await prisma.pendaftarDinamis.findUnique({
          where: { id: regId },
          include: { kelas: true, periode: true }
        })
        if (pendaftar) {
          if (!klsName) klsName = pendaftar.kelas?.nama || pendaftar.kelas?.slug
          if (!prdName) prdName = pendaftar.periode?.nama
        }
      }

      // Query active period from DB if period name is still missing
      if (!prdName) {
        const activePeriode = await prisma.periodePendaftaran.findFirst({
          where: { aktif: true }
        })
        prdName = activePeriode?.nama
      }

      // Query latest period from DB if no active period exists
      if (!prdName) {
        const latestPeriode = await prisma.periodePendaftaran.findFirst({
          orderBy: { createdAt: "desc" }
        })
        prdName = latestPeriode?.nama
      }

      // Ultimate fallback if database has zero period records: current year
      if (!prdName) {
        prdName = new Date().getFullYear().toString()
      }

      const kls = slugifyFolder(klsName || "kelas")
      const prd = slugifyFolder(prdName)
      folder = `sim-rumah-tahsin/pendaftaran/${kls}/${prd}`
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
    const mediaFile = await prisma.mediaFile.findUnique({
      where: { storagePath }
    })
    
    if (!mediaFile) {
      throw new Error("File tidak ditemukan")
    }

    // Extract public_id from storagePath (remove extension)
    const parts = storagePath.split(".")
    parts.pop() // remove extension
    const publicId = parts.join(".")
    
    const ext = storagePath.split(".").pop()?.toLowerCase() || ""
    const resourceType = ext === "pdf" ? "raw" : "image"

    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
    } catch (e) {
      console.error("Cloudinary deletion failed, continuing database delete:", e)
    }

    await prisma.mediaFile.delete({
      where: { storagePath }
    })

    return { ok: true }
  }

  static getCloudinaryUrl(storagePath: string, contentType: string): string {
    const ext = storagePath.split(".").pop()?.toLowerCase() || ""
    const resourceType = ext === "pdf" ? "raw" : "image"
    return `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload/${storagePath}`
  }
}
