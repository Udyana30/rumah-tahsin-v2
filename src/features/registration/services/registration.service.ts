import { prisma } from "@/lib/prisma"
import { StatusPendaftar, StatusSiswa, StatusPembayaran, Gender, DeleteMode } from "@prisma/client"
import crypto from "crypto"
import { formatDateIndo, INDO_MONTHS_LONG } from "@/utils/date-utils"
import { NotificationService } from "@/services/notification.service"
import { MetaCapiService } from "@/features/marketing/services/meta-capi.service"
import { UploadService } from "@/services/upload.service"

function formatNomorPendaftaran(nomorPendaftaran?: string | null, id?: string, createdAt?: Date | string | null): string {
  if (nomorPendaftaran && nomorPendaftaran.trim()) {
    return nomorPendaftaran
  }
  const dateStr = createdAt ? new Date(createdAt).toISOString().slice(0, 10).replace(/-/g, "") : new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const suffix = (id || "XXXX").replace(/-/g, "").slice(0, 4).toUpperCase()
  return `PD-${dateStr}-${suffix}`
}

function extractFormFilePaths(formData: unknown): string[] {
  if (!formData || typeof formData !== "object") return []
  const paths: string[] = []

  Object.values(formData as Record<string, any>).forEach((val) => {
    if (!val) return
    if (typeof val === "object" && (val.path || val.url)) {
      paths.push(val.path || val.url)
    } else if (typeof val === "string" && val.trim()) {
      const str = val.trim()
      if (str.startsWith("{") && str.endsWith("}")) {
        try {
          const parsed = JSON.parse(str)
          if (parsed.path || parsed.url) paths.push(parsed.path || parsed.url)
        } catch {}
      } else if (str.startsWith("sim-rumah-tahsin/") || str.startsWith("http://") || str.startsWith("https://")) {
        paths.push(str)
      }
    }
  })

  return paths
}

function cleanupReplacedFiles(oldPaths: string[], newPaths: string[]) {
  const nextSet = new Set(newPaths)
  for (const oldPath of oldPaths) {
    if (oldPath && !nextSet.has(oldPath)) {
      UploadService.deleteFile(oldPath).catch((err) =>
        console.error(`[RegistrationService] Gagal hapus file lama '${oldPath}':`, err)
      )
    }
  }
}

export class RegistrationService {
  static async listPendaftar(filters: {
    status?: string
    kelasId?: string
    periodeId?: string
  }) {
    const whereClause: any = {}

    if (filters.status && filters.status !== "semua") {
      let statusEnum: any
      if (filters.status === "Menunggu Pembayaran" || filters.status === "Menunggu_Pembayaran") statusEnum = StatusPendaftar.Menunggu_Pembayaran
      else if (filters.status === "Follow Up" || filters.status === "Follow_Up") statusEnum = (StatusPendaftar as any).Follow_Up ?? "Follow_Up"
      else if (filters.status === "Menunggu Verifikasi" || filters.status === "Menunggu_Verifikasi") statusEnum = StatusPendaftar.Menunggu_Verifikasi
      else if (filters.status === "Disetujui") statusEnum = StatusPendaftar.Disetujui
      else if (filters.status === "Ditolak") statusEnum = StatusPendaftar.Ditolak
      else if (filters.status === "Revisi Diperlukan" || filters.status === "Revisi_Diperlukan") statusEnum = StatusPendaftar.Revisi_Diperlukan
      else if (filters.status === "Siswa Aktif" || filters.status === "Siswa_Aktif") statusEnum = StatusPendaftar.Siswa_Aktif

      if (statusEnum) {
        whereClause.status = statusEnum
      }
    }

    if (filters.kelasId && filters.kelasId !== "semua") {
      whereClause.kelasId = filters.kelasId
    }

    if (filters.periodeId && filters.periodeId !== "semua") {
      whereClause.periodeId = filters.periodeId
    }

    const list = await prisma.pendaftarDinamis.findMany({
      where: whereClause,
      include: {
        kelas: {
          select: {
            id: true,
            nama: true,
            slug: true,
            formSchema: true
          }
        },
        periode: {
          select: {
            nama: true,
            aktif: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    })

    // Map to camelCase / flat format expected by frontend
    return list.map((item) => RegistrationService.mapPendaftarToDTO(item))
  }

  static async getPendaftarDetail(idOrNomor: string) {
    const item = await prisma.pendaftarDinamis.findFirst({
      where: {
        OR: [
          { id: idOrNomor },
          { nomorPendaftaran: idOrNomor }
        ]
      },
      include: {
        kelas: true,
        periode: true
      }
    })

    if (!item) return null
    return RegistrationService.mapPendaftarToDTO(item)
  }

  static mapPendaftarToDTO(item: any) {
    if (!item) return null

    return {
      id: item.id,
      nomor_pendaftaran: formatNomorPendaftaran(item.nomorPendaftaran, item.id, item.createdAt),
      kelas_id: item.kelasId,
      kelas_nama: item.kelas?.nama || "—",
      kelas_slug: item.kelas?.slug || "",
      biaya: item.biaya,
      formData: item.formData,
      buktiPath: item.buktiPath,
      status: item.status,
      delete_mode: item.deleteMode,
      auto_delete_at: item.autoDeleteAt,
      periode_id: item.periodeId,
      periode_nama: item.periode?.nama || null,
      akun_generated: item.akunGenerated,
      siswa_nis: item.siswaNis,
      created_at: item.createdAt,
      submitted_at: item.submittedAt,
      approved_at: item.approvedAt,
      approved_by: item.approvedBy,
      rejected_at: item.rejectedAt,
      rejected_by: item.rejectedBy,
      alasan_tolak: item.alasanTolak,
      revisi_catatan: item.revisiCatatan,
      revisi_at: item.revisiAt,
      akun_at: item.akunAt,
      kelas: item.kelas
    }
  }

  static async createPendaftar(
    slug: string,
    formData: any,
    buktiPath?: string | null,
    pendaftarId?: string | null,
    nomorPendaftaran?: string | null,
    utmParams?: {
      utmSource?: string
      utmMedium?: string
      utmCampaign?: string
      utmContent?: string
      utmTerm?: string
      fbclid?: string
    }
  ) {
    const kelas = await prisma.kelas.findFirst({
      where: { slug, aktif: true }
    })
    if (!kelas) {
      throw new Error("Kelas tidak ditemukan")
    }

    // Validate required fields
    const formSchema = (kelas.formSchema as any[]) || []
    for (const field of formSchema) {
      if (field.required && !formData?.[field.id]) {
        throw new Error(`Field '${field.label}' wajib diisi`)
      }
    }

    if (pendaftarId) {
      // Check if registration already exists in database
      const existing = await prisma.pendaftarDinamis.findFirst({
        where: { id: pendaftarId, kelas: { slug } }
      })
      if (existing) {
        const oldFormPaths = extractFormFilePaths(existing.formData)
        const updated = await prisma.pendaftarDinamis.update({
          where: { id: pendaftarId },
          data: {
            formData: formData ?? {},
            utmSource: utmParams?.utmSource || existing.utmSource,
            utmMedium: utmParams?.utmMedium || existing.utmMedium,
            utmCampaign: utmParams?.utmCampaign || existing.utmCampaign,
            utmContent: utmParams?.utmContent || existing.utmContent,
            utmTerm: utmParams?.utmTerm || existing.utmTerm,
            fbclid: utmParams?.fbclid || existing.fbclid,
          }
        })

        cleanupReplacedFiles(oldFormPaths, extractFormFilePaths(formData ?? {}))

        return {
          ok: true,
          id: pendaftarId,
          nomorPendaftaran: updated.nomorPendaftaran || pendaftarId,
          status: updated.status
        }
      }
    }

    // Determine registration period
    let periodId = kelas.periodeId
    if (!periodId) {
      const activePeriod = await prisma.periodePendaftaran.findFirst({
        where: { aktif: true }
      })
      if (activePeriod) {
        periodId = activePeriod.id
      }
    }

    // Generate secure UUID v4 & human-readable registration code
    const generatedId = crypto.randomUUID()
    const targetId = (pendaftarId && pendaftarId.trim()) ? pendaftarId : generatedId
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "")
    const suffix = targetId.replace(/-/g, "").slice(0, 4).toUpperCase()
    const autoNomorPendaftaran = `PD-${dateStr}-${suffix}`

    const finalNomorPendaftaran = (nomorPendaftaran && nomorPendaftaran.trim()) ? nomorPendaftaran : autoNomorPendaftaran
    const status = buktiPath ? StatusPendaftar.Menunggu_Verifikasi : StatusPendaftar.Menunggu_Pembayaran
    const autoDeleteAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours expiry

    const existing = await prisma.pendaftarDinamis.findUnique({
      where: { id: targetId }
    })

    let doc
    if (existing) {
      const oldFormPaths = extractFormFilePaths(existing.formData)
      const isFollowUp = (existing.status as any) === ((StatusPendaftar as any).Follow_Up ?? "Follow_Up")
      const updatedStatus = buktiPath
        ? StatusPendaftar.Menunggu_Verifikasi
        : (existing.status === StatusPendaftar.Disetujui || existing.status === StatusPendaftar.Siswa_Aktif || isFollowUp ? existing.status : StatusPendaftar.Menunggu_Pembayaran)

      doc = await prisma.pendaftarDinamis.update({
        where: { id: targetId },
        data: {
          formData: formData ?? existing.formData ?? {},
          buktiPath: buktiPath !== null && buktiPath !== undefined ? buktiPath : existing.buktiPath,
          nomorPendaftaran: finalNomorPendaftaran || existing.nomorPendaftaran,
          status: updatedStatus,
          submittedAt: buktiPath ? new Date() : existing.submittedAt,
        }
      })

      cleanupReplacedFiles(
        oldFormPaths,
        extractFormFilePaths(formData ?? existing.formData ?? {})
      )
      if (buktiPath && existing.buktiPath && existing.buktiPath !== buktiPath) {
        cleanupReplacedFiles([existing.buktiPath], [buktiPath])
      }
    } else {
      doc = await prisma.pendaftarDinamis.create({
        data: {
          id: targetId,
          nomorPendaftaran: finalNomorPendaftaran,
          kelasId: kelas.id,
          biaya: kelas.biaya ?? 0,
          formData: formData ?? {},
          buktiPath: buktiPath || null,
          status,
          deleteMode: DeleteMode.otomatis,
          autoDeleteAt,
          periodeId: periodId,
          submittedAt: buktiPath ? new Date() : null,
          utmSource: utmParams?.utmSource || null,
          utmMedium: utmParams?.utmMedium || null,
          utmCampaign: utmParams?.utmCampaign || null,
          utmContent: utmParams?.utmContent || null,
          utmTerm: utmParams?.utmTerm || null,
          fbclid: utmParams?.fbclid || null,
        }
      })
    }

    // Asynchronously dispatch Meta CAPI Lead Event in background (Non-blocking)
    const pendaftarNama = (formData as any)?.nama || (formData as any)?.namaLengkap || ""
    const pendaftarPhone = (formData as any)?.whatsapp || (formData as any)?.phone || ""
    const pendaftarEmail = (formData as any)?.email || ""
    
    MetaCapiService.sendEvent({
      eventName: "Lead",
      eventId: doc.id,
      eventSourceUrl: `/daftar/${kelas.slug}`,
      userData: {
        name: pendaftarNama,
        phone: pendaftarPhone,
        email: pendaftarEmail,
        fbclid: utmParams?.fbclid,
      },
      customData: {
        contentName: kelas.nama,
        contentType: "product",
        currency: "IDR",
        value: kelas.biaya,
      },
    }).catch((err) => console.error("[RegistrationService] Meta CAPI Lead error:", err))

    // Only trigger push notification and purchase event if payment proof (buktiPath) is attached/submitted
    if (buktiPath) {
      MetaCapiService.sendEvent({
        eventName: "Purchase",
        eventId: `purchase-${doc.id}`,
        eventSourceUrl: `/daftar/${kelas.slug}`,
        userData: {
          name: pendaftarNama,
          phone: pendaftarPhone,
          email: pendaftarEmail,
          fbclid: utmParams?.fbclid,
        },
        customData: {
          contentName: kelas.nama,
          contentType: "product",
          currency: "IDR",
          value: kelas.biaya,
          orderId: doc.nomorPendaftaran || doc.id,
        },
      }).catch((err) => console.error("[RegistrationService] Meta CAPI Purchase error:", err))

      NotificationService.notifyRegistrationReceived({
        pendaftarNama: pendaftarNama || `Pendaftar ${generatedId}`,
        pendaftarId: doc.id,
        kelasNama: kelas.nama,
      }).catch((err) => console.error("[RegistrationService] Push notification trigger error:", err))
    }

    return {
      ok: true,
      id: doc.id,
      status: doc.status
    }
  }

  static async attachBuktiPendaftar(slug: string, id: string, buktiPath: string) {
    if (!buktiPath) {
      throw new Error("Bukti wajib diunggah")
    }

    const pendaftar = await prisma.pendaftarDinamis.findFirst({
      where: { id, kelas: { slug } },
      include: { kelas: true }
    })
    if (!pendaftar) {
      throw new Error("Pendaftaran tidak ditemukan")
    }

    const updated = await prisma.pendaftarDinamis.update({
      where: { id },
      data: {
        buktiPath,
        status: StatusPendaftar.Menunggu_Verifikasi,
        submittedAt: new Date()
      }
    })

    // Clean up previous proof file on Cloudinary if replaced
    if (pendaftar.buktiPath && pendaftar.buktiPath !== buktiPath) {
      cleanupReplacedFiles([pendaftar.buktiPath], [buktiPath])
    }

    const pendaftarNama = (pendaftar.formData as any)?.nama || (pendaftar.formData as any)?.namaLengkap || `Pendaftar ${pendaftar.id}`
    const pendaftarPhone = (pendaftar.formData as any)?.whatsapp || (pendaftar.formData as any)?.phone || ""
    const pendaftarEmail = (pendaftar.formData as any)?.email || ""
    const nominalBiaya = pendaftar.biaya || pendaftar.kelas?.biaya || 0

    // Asynchronously dispatch Meta CAPI Purchase Event upon payment proof submission (Real-time, Non-blocking)
    MetaCapiService.sendEvent({
      eventName: "Purchase",
      eventId: `purchase-${pendaftar.id}`,
      eventSourceUrl: `/daftar/${slug}`,
      userData: {
        name: pendaftarNama,
        phone: pendaftarPhone,
        email: pendaftarEmail,
        fbclid: pendaftar.fbclid || undefined,
      },
      customData: {
        contentName: pendaftar.kelas?.nama || "Pendaftaran Kelas",
        contentType: "product",
        currency: "IDR",
        value: nominalBiaya,
        orderId: pendaftar.nomorPendaftaran || pendaftar.id,
      },
    }).catch((err) => console.error("[RegistrationService] Meta CAPI Purchase error:", err))

    NotificationService.notifyRegistrationReceived({
      pendaftarNama,
      pendaftarId: pendaftar.id,
      kelasNama: pendaftar.kelas?.nama || slug,
    }).catch((err) => console.error("[RegistrationService] Push notification trigger error:", err))

    return {
      ok: true,
      status: updated.status
    }
  }

  static async updatePendaftarStatus(
    id: string,
    data: {
      status: "approve" | "reject" | "request-revisi" | "revert" | "follow-up" | "cancel-follow-up"
      catatan?: string
      performedByName: string
    }
  ) {
    const existing = await prisma.pendaftarDinamis.findUnique({
      where: { id },
      include: { kelas: true }
    })
    if (!existing) {
      throw new Error("Pendaftar tidak ditemukan")
    }

    const updateData: any = {}
    if (data.status === "approve") {
      updateData.status = StatusPendaftar.Disetujui
      updateData.approvedAt = new Date()
      updateData.approvedBy = data.performedByName
    } else if (data.status === "reject") {
      updateData.status = StatusPendaftar.Ditolak
      updateData.rejectedAt = new Date()
      updateData.rejectedBy = data.performedByName
      updateData.alasanTolak = data.catatan || ""
    } else if (data.status === "request-revisi") {
      updateData.status = StatusPendaftar.Revisi_Diperlukan
      updateData.revisiAt = new Date()
      updateData.revisiCatatan = data.catatan || ""
      updateData.approvedBy = data.performedByName
    } else if (data.status === "revert") {
      updateData.status = StatusPendaftar.Menunggu_Verifikasi
      updateData.rejectedAt = null
      updateData.rejectedBy = null
      updateData.alasanTolak = null
      updateData.revisiAt = null
      updateData.revisiCatatan = null
    } else if (data.status === "follow-up") {
      updateData.status = (StatusPendaftar as any).Follow_Up ?? "Follow_Up"
    } else if (data.status === "cancel-follow-up") {
      updateData.status = StatusPendaftar.Menunggu_Pembayaran
    }

    const updated = await prisma.pendaftarDinamis.update({
      where: { id },
      data: updateData
    })

    return { ok: true, status: updated.status }
  }

  static async updateDeleteSettings(
    id: string,
    data: {
      deleteMode: "otomatis" | "manual"
      autoDeleteAt?: string | null
    }
  ) {
    const existing = await prisma.pendaftarDinamis.findUnique({
      where: { id }
    })
    if (!existing) {
      throw new Error("Pendaftar tidak ditemukan")
    }

    const mode = data.deleteMode === "manual" ? DeleteMode.manual : DeleteMode.otomatis
    const deleteTime = data.autoDeleteAt ? new Date(data.autoDeleteAt) : null

    await prisma.pendaftarDinamis.update({
      where: { id },
      data: {
        deleteMode: mode,
        autoDeleteAt: deleteTime
      }
    })

    return { ok: true }
  }

  static async deletePendaftar(id: string) {
    const existing = await prisma.pendaftarDinamis.findUnique({
      where: { id }
    })
    if (!existing) {
      throw new Error("Pendaftar tidak ditemukan")
    }

    // Collect all media file paths belonging to this registrant (buktiPath & form attachments)
    const filePathsToDelete: string[] = [
      ...(existing.buktiPath ? [existing.buktiPath] : []),
      ...extractFormFilePaths(existing.formData),
    ]

    // Clean up files from Cloudinary & mediaFile table
    for (const filePath of filePathsToDelete) {
      try {
        await UploadService.deleteFile(filePath)
      } catch (err) {
        console.error(`[RegistrationService] Gagal menghapus file Cloudinary '${filePath}':`, err)
      }
    }

    await prisma.pendaftarDinamis.delete({
      where: { id }
    })

    return { ok: true }
  }

  static async finalisasiKelompok(id: string, kelompokId: string) {
    const pendaftar = await prisma.pendaftarDinamis.findUnique({
      where: { id },
      include: { kelas: true }
    })
    if (!pendaftar) {
      throw new Error("Pendaftar tidak ditemukan")
    }
    if (pendaftar.status !== StatusPendaftar.Disetujui) {
      throw new Error("Pendaftaran belum disetujui")
    }
    if (pendaftar.akunGenerated) {
      throw new Error("Pendaftar ini sudah dikelompokkan")
    }

    const kelompok = await prisma.kelompok.findUnique({
      where: { id: kelompokId }
    })
    if (!kelompok) {
      throw new Error("Kelompok belajar tidak ditemukan")
    }

    const kelas = pendaftar.kelas
    if (!kelas) {
      throw new Error("Kelas pendaftar tidak ditemukan")
    }

    let prefix = kelompok.prefixNis || ""
    if (!prefix) {
      const year = new Date().getFullYear()
      prefix = `RT-${year}-`
    }

    // Find unique NIS
    let seq = kelompok.lastSeq || 1
    let nis = ""
    while (true) {
      nis = `${prefix}${String(seq).padStart(4, "0")}`
      const duplicate = await prisma.siswa.findUnique({
        where: { nis }
      })
      if (!duplicate) {
        break
      }
      seq++
    }

    // Heuristics: extract student fields from formData
    let nama = ""
    let whatsapp = ""
    let alamat = ""
    let ttl = ""
    let namaAyah = ""
    let hpAyah = ""
    let namaIbu = ""
    let hpIbu = ""
    let jenisKelamin = pendaftar.formData ? (pendaftar.formData as any).jenisKelamin || "Laki-laki" : "Laki-laki"

    const formSchema = (kelas.formSchema as any[]) || []
    const rawData = (pendaftar.formData as any) || {}

    for (const f of formSchema) {
      const fid = f.id
      const lbl = (f.label || "").toLowerCase()
      const val = rawData[fid]
      if (!val) continue
      const valStr = String(val).trim()

      if (lbl.includes("nama") && !nama) {
        nama = valStr
      }
      if (
        (lbl.includes("whatsapp") || lbl.includes("hp") || lbl.includes("telepon") || lbl.includes("telp")) &&
        !whatsapp &&
        !lbl.includes("ayah") &&
        !lbl.includes("ibu")
      ) {
        whatsapp = valStr
      }
      if (lbl.includes("alamat") || lbl.includes("address") || lbl.includes("tempat tinggal")) {
        alamat = valStr
      } else if (lbl.includes("ttl") || lbl.includes("lahir") || lbl.includes("birth")) {
        ttl = valStr
      } else if (lbl.includes("nama") && (lbl.includes("ayah") || lbl.includes("father") || lbl.includes("ortu") || lbl.includes("orang tua"))) {
        if (!namaAyah) namaAyah = valStr
      } else if (
        (lbl.includes("hp") || lbl.includes("telepon") || lbl.includes("telp") || lbl.includes("wa") || lbl.includes("whatsapp")) &&
        (lbl.includes("ayah") || lbl.includes("father") || lbl.includes("ortu") || lbl.includes("orang tua"))
      ) {
        if (!hpAyah) hpAyah = valStr
      } else if (lbl.includes("nama") && (lbl.includes("ibu") || lbl.includes("mother"))) {
        namaIbu = valStr
      } else if (
        (lbl.includes("hp") || lbl.includes("telepon") || lbl.includes("telp") || lbl.includes("wa") || lbl.includes("whatsapp")) &&
        (lbl.includes("ibu") || lbl.includes("mother"))
      ) {
        hpIbu = valStr
      } else if (lbl.includes("kelamin") || lbl.includes("gender")) {
        if (valStr.toLowerCase().includes("perempuan") || valStr.toLowerCase().includes("wanita") || valStr.toLowerCase().startsWith("p")) {
          jenisKelamin = "Perempuan"
        } else {
          jenisKelamin = "Laki-laki"
        }
      }
    }

    if (!nama) {
      nama = `Siswa ${nis}`
    }

    const genderEnum = jenisKelamin === "Perempuan" ? Gender.Perempuan : Gender.Laki_laki
    const now = new Date()
    const todayDateOnly = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    const bulanMulaiSpp = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1))

    // Siapkan data transaksi pembayaran SPP bulan pertama dari data pendaftaran
    const initialMonthName = INDO_MONTHS_LONG[now.getMonth()]
    const initialYear = now.getFullYear()
    const nominalSpp = pendaftar.biaya > 0 ? pendaftar.biaya : (kelas.biaya ?? 150000)
    const dateCode = now.toISOString().slice(0, 10).replace(/-/g, "")
    const regSuffix = pendaftar.id.replace(/-/g, "").slice(0, 8).toUpperCase()
    const paymentId = `TRX-REG-${dateCode}-${regSuffix}`
    const paymentDate = pendaftar.submittedAt || pendaftar.approvedAt || now
    const validatorName = pendaftar.approvedBy || "Admin"
    const nomorReg = formatNomorPendaftaran(pendaftar.nomorPendaftaran, pendaftar.id, pendaftar.createdAt)

    // Database Transaction (Atomic: Siswa + Relasi + Pembayaran & Detail SPP + AuditLog)
    await prisma.$transaction(async (tx) => {
      await tx.siswa.create({
        data: {
          nis,
          nama,
          status: StatusSiswa.Aktif,
          tanggalDaftar: todayDateOnly, // stored as @db.Date
          bulanMulaiSpp,
          whatsapp,
          jenisKelamin: genderEnum,
          ttl,
          alamat,
          namaAyah: namaAyah || null,
          hpAyah: hpAyah || null,
          namaIbu: namaIbu || null,
          hpIbu: hpIbu || null,
          formData: pendaftar.formData ?? {},
          periodeId: pendaftar.periodeId
        }
      })

      await tx.siswaKelas.create({
        data: {
          siswaNis: nis,
          kelasId: kelas.id
        }
      })

      await tx.siswaKelompok.create({
        data: {
          siswaNis: nis,
          kelompokId
        }
      })

      await tx.pendaftarDinamis.update({
        where: { id },
        data: {
          status: StatusPendaftar.Siswa_Aktif,
          akunGenerated: true,
          siswaNis: nis,
          akunAt: now
        }
      })

      await tx.kelompok.update({
        where: { id: kelompokId },
        data: {
          lastSeq: seq + 1
        }
      })

      await tx.pembayaran.create({
        data: {
          id: paymentId,
          nis,
          total: nominalSpp,
          keterangan: `Pembayaran Pendaftaran & SPP ${initialMonthName} ${initialYear}`,
          tanggal: paymentDate,
          buktiPath: pendaftar.buktiPath || null,
          pengirim: nama,
          catatan: `Otomatis tercatat dari penempatan pendaftaran ${nomorReg} (${kelas.nama} - ${kelompok.nama})`,
          status: StatusPembayaran.Tervalidasi,
          validatedBy: validatorName,
          validatedAt: pendaftar.approvedAt || now,
          detailPembayaran: {
            create: {
              item: `SPP ${initialMonthName}`,
              bulan: initialMonthName,
              tahun: initialYear,
              nominal: nominalSpp,
              kelasId: kelas.id
            }
          }
        }
      })

      await tx.auditLog.create({
        data: {
          action: "validate_pembayaran",
          pembayaranId: paymentId,
          nis,
          performedByName: validatorName,
          performedByEmail: validatorName.includes("@") ? validatorName : "admin@tahsin.com",
          catatan: `Validasi otomatis dari penempatan pendaftaran ${nomorReg}`
        }
      })
    })

    return { ok: true, nis, nama }
  }

  static async finalisasiKelompokBulk(ids: string[], kelompokId: string) {
    const kelompok = await prisma.kelompok.findUnique({
      where: { id: kelompokId }
    })
    if (!kelompok) {
      throw new Error("Kelompok belajar tidak ditemukan")
    }

    const results: { nis: string; nama: string }[] = []
    for (const id of ids) {
      try {
        const res = await this.finalisasiKelompok(id, kelompokId)
        results.push({ nis: res.nis, nama: res.nama })
      } catch (err: any) {
        // Skip pendaftar that fails check (e.g. status not approved, or already converted)
        console.warn(`Finalisasi gagal untuk pendaftar ${id}: ${err.message}`)
      }
    }

    return results
  }

  // --- Legacy Pendaftaran ---
  static async listPendaftaranLegacy() {
    return await prisma.pendaftaranLegacy.findMany({
      orderBy: { createdAt: "desc" }
    })
  }

  static async createPendaftaranLegacy(data: {
    nama: string
    umur?: number | null
    kelas: string
    whatsapp: string
    namaOrtu?: string | null
    alamat?: string | null
    catatan?: string | null
  }) {
    const randomSuffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()
    const id = `PD-${randomSuffix}`

    const doc = await prisma.pendaftaranLegacy.create({
      data: {
        id,
        nama: data.nama,
        umur: data.umur,
        kelas: data.kelas,
        whatsapp: data.whatsapp,
        namaOrtu: data.namaOrtu,
        alamat: data.alamat,
        catatan: data.catatan,
        status: "Menunggu Konfirmasi",
        tanggal: formatDateIndo(new Date(), "short")
      }
    })

    return { ok: true, id: doc.id }
  }

  static async approvePendaftaranLegacy(id: string) {
    const pendaftar = await prisma.pendaftaranLegacy.findUnique({
      where: { id }
    })
    if (!pendaftar) {
      throw new Error("Pendaftaran tidak ditemukan")
    }

    await prisma.pendaftaranLegacy.update({
      where: { id },
      data: {
        status: "Disetujui",
        approvedAt: new Date()
      }
    })

    return { ok: true }
  }

  static async rejectPendaftaranLegacy(id: string) {
    const pendaftar = await prisma.pendaftaranLegacy.findUnique({
      where: { id }
    })
    if (!pendaftar) {
      throw new Error("Pendaftaran tidak ditemukan")
    }

    await prisma.pendaftaranLegacy.update({
      where: { id },
      data: {
        status: "Ditolak",
        rejectedAt: new Date()
      }
    })

    return { ok: true }
  }
}
