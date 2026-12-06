import { prisma } from "@/lib/prisma"
import { Gender, StatusPembayaran, StatusPendaftar, StatusSiswa } from "@prisma/client"
import { resolveSppStartInfo } from "@/utils/spp-start-utils"
import { normalizePhoneToWA } from "@/utils/whatsapp-utils"
import {
  extractStudentProfileFromFormData,
  formatNomorPendaftaran,
} from "@/features/registration/services/registration.service"
import {
  extractCandidateThirdInfo,
  extractRegistrantName,
  extractRegistrantPhone,
  getStatusLabel,
} from "@/features/registration/utils/status-utils"
import {
  cleanAngkatanValue,
  cleanKelompokValue,
  cleanNamaValue,
  cleanNisValue,
  cleanNomorPendaftaranValue,
  cleanWhatsappValue,
  doesAngkatanMatchPeriode,
  extractAngkatanToken,
  normalizeNameKey,
} from "../utils/placement-spreadsheet"
import type {
  PlacementAmbiguousCandidate,
  PlacementExecuteResponse,
  PlacementPreviewGroupSummary,
  PlacementPreviewResponse,
  PlacementPreviewRowResult,
  PlacementRollbackPayload,
  PlacementRollbackResponse,
  PlacementSpreadsheetRowInput,
} from "../types"

export interface PlacementPreviewRequest {
  kelasId: string
  periodeId: string
  defaultKapasitas?: number
  rows: PlacementSpreadsheetRowInput[]
}

export interface PlacementExecuteItem {
  rowNumber: number
  nis: string
  pendaftarId: string
  kelompok: string
  angkatan?: string
}

export interface PlacementExecuteRequest {
  kelasId: string
  periodeId: string
  defaultKapasitas?: number
  items: PlacementExecuteItem[]
}

export class GroupPlacementImportService {
  /**
   * Tahap 2 (Pengecekan Ketat / Dry-Run):
   * Memvalidasi keunikan NIS, pembersihan data, kecocokan angkatan, dan pencocokan ketat pendaftar
   * HANYA pada kelas & periode target (mengisolasi nama redundan per kelas yang sama).
   */
  static async previewPlacementImport(
    input: PlacementPreviewRequest
  ): Promise<PlacementPreviewResponse> {
    const defaultKapasitas = Math.max(1, Math.min(200, Math.trunc(input.defaultKapasitas ?? 10)))

    const [kelas, periode] = await Promise.all([
      prisma.kelas.findUnique({
        where: { id: input.kelasId },
        select: { id: true, nama: true, kapasitas: true, biaya: true, formSchema: true },
      }),
      prisma.periodePendaftaran.findUnique({
        where: { id: input.periodeId },
        select: { id: true, nama: true, bulanMulaiSpp: true },
      }),
    ])

    if (!kelas) throw new Error("Kelas target tidak ditemukan")
    if (!periode) throw new Error("Periode / Angkatan target tidak ditemukan")

    const sppInfo = resolveSppStartInfo(periode.bulanMulaiSpp)

    // Bersihkan ulang setiap baris input (defense-in-depth)
    const cleanedRows: PlacementSpreadsheetRowInput[] = input.rows.map((r) => ({
      ...r,
      nis: cleanNisValue(r.nis || r.rawNis),
      rawNis: r.rawNis ?? r.nis ?? "",
      nama: cleanNamaValue(r.nama || r.rawNama),
      rawNama: r.rawNama ?? r.nama ?? "",
      kelompok: cleanKelompokValue(r.kelompok || r.rawKelompok),
      rawKelompok: r.rawKelompok ?? r.kelompok ?? "",
      angkatan: cleanAngkatanValue(r.angkatan || r.rawAngkatan),
      rawAngkatan: r.rawAngkatan ?? r.angkatan ?? "",
      noPendaftaran: r.noPendaftaran ? cleanNomorPendaftaranValue(r.noPendaftaran) : undefined,
      whatsapp: r.whatsapp ? cleanWhatsappValue(r.whatsapp) : undefined,
    }))

    const uniqueNisList = Array.from(
      new Set(cleanedRows.map((r) => r.nis).filter((n) => Boolean(n)))
    )

    const [classRegistrants, existingStudents, existingClassGroups] = await Promise.all([
      prisma.pendaftarDinamis.findMany({
        where: { kelasId: input.kelasId },
        select: {
          id: true,
          nomorPendaftaran: true,
          status: true,
          akunGenerated: true,
          siswaNis: true,
          periodeId: true,
          formData: true,
          biaya: true,
          buktiPath: true,
          submittedAt: true,
          approvedAt: true,
          approvedBy: true,
          createdAt: true,
        },
      }),
      uniqueNisList.length > 0
        ? prisma.siswa.findMany({
            where: { nis: { in: uniqueNisList } },
            select: { nis: true, nama: true },
          })
        : Promise.resolve([]),
      prisma.kelompok.findMany({
        where: { kelasId: input.kelasId },
        include: {
          _count: {
            select: {
              siswaKelompok: {
                where: { siswa: { status: { in: ["Aktif", "Cuti"] } } },
              },
            },
          },
        },
      }),
    ])

    const existingSiswaByNis = new Map(existingStudents.map((s) => [s.nis, s]))

    const nisCountInFile = new Map<string, number>()
    for (const r of cleanedRows) {
      if (r.nis) {
        nisCountInFile.set(r.nis, (nisCountInFile.get(r.nis) ?? 0) + 1)
      }
    }

    // Bangun indeks pendaftar HANYA dari kelas target
    interface EnrichedCandidate {
      id: string
      nomorPendaftaran: string
      status: StatusPendaftar
      akunGenerated: boolean
      siswaNis: string | null
      periodeId: string | null
      nama: string
      nameKey: string
      whatsapp: string
      waNormalized: string
      thirdInfo: { type: "alamat" | "email"; value: string } | null
      approvedAtIso: string | null
    }

    const enriched: EnrichedCandidate[] = classRegistrants.map((p) => {
      const regWithClass = { ...p, kelas }
      const nama = extractRegistrantName(regWithClass)
      const whatsapp = extractRegistrantPhone(regWithClass)
      const thirdInfo = extractCandidateThirdInfo(regWithClass)
      const nomorPendaftaran = formatNomorPendaftaran(p.nomorPendaftaran, p.id, p.createdAt)
      return {
        id: p.id,
        nomorPendaftaran,
        status: p.status,
        akunGenerated: p.akunGenerated,
        siswaNis: p.siswaNis,
        periodeId: p.periodeId,
        nama,
        nameKey: normalizeNameKey(nama),
        whatsapp,
        waNormalized: whatsapp ? normalizePhoneToWA(whatsapp) : "",
        thirdInfo,
        approvedAtIso: p.approvedAt ? p.approvedAt.toISOString() : null,
      }
    })

    const eligibleById = new Map<string, EnrichedCandidate>()
    const allById = new Map<string, EnrichedCandidate>()
    const eligibleByNomor = new Map<string, EnrichedCandidate>()
    const allByNomor = new Map<string, EnrichedCandidate[]>()
    const eligibleByNameKey = new Map<string, EnrichedCandidate[]>()
    const otherByNameKey = new Map<string, EnrichedCandidate[]>()

    for (const c of enriched) {
      allById.set(c.id, c)
      const noKey = c.nomorPendaftaran.toLowerCase()
      if (!allByNomor.has(noKey)) allByNomor.set(noKey, [])
      allByNomor.get(noKey)!.push(c)

      const isEligible =
        c.periodeId === input.periodeId &&
        c.status === StatusPendaftar.Disetujui &&
        !c.akunGenerated

      if (isEligible) {
        eligibleById.set(c.id, c)
        eligibleByNomor.set(noKey, c)
        if (c.nameKey) {
          if (!eligibleByNameKey.has(c.nameKey)) eligibleByNameKey.set(c.nameKey, [])
          eligibleByNameKey.get(c.nameKey)!.push(c)
        }
      } else if (c.nameKey) {
        if (!otherByNameKey.has(c.nameKey)) otherByNameKey.set(c.nameKey, [])
        otherByNameKey.get(c.nameKey)!.push(c)
      }
    }

    // Evaluasi setiap baris secara ketat
    const rowResults: PlacementPreviewRowResult[] = cleanedRows.map((row) => {
      const messages: string[] = []
      const cleanedFields: string[] = []

      if (row.rawNis && row.rawNis !== row.nis) {
        cleanedFields.push(`NIS: "${row.rawNis}" → "${row.nis}"`)
      }
      if (row.rawNama && row.rawNama !== row.nama) {
        cleanedFields.push(`Nama: "${row.rawNama}" → "${row.nama}"`)
      }
      if (row.rawKelompok && row.rawKelompok !== row.kelompok) {
        cleanedFields.push(`Kelompok: "${row.rawKelompok}" → "${row.kelompok}"`)
      }
      if (row.rawAngkatan && row.rawAngkatan !== row.angkatan) {
        cleanedFields.push(`Angkatan: "${row.rawAngkatan}" → "${row.angkatan}"`)
      }

      // 1. Validasi NIS wajib & unik
      if (!row.nis) {
        messages.push("NIS wajib diisi.")
      } else {
        if ((nisCountInFile.get(row.nis) ?? 0) > 1) {
          messages.push(`NIS "${row.nis}" duplikat di dalam file spreadsheet.`)
        }
        const existingSiswa = existingSiswaByNis.get(row.nis)
        if (existingSiswa) {
          messages.push(
            `NIS "${row.nis}" sudah ada dan terdaftar atas nama ${existingSiswa.nama}.`
          )
        }
      }

      // 2. Validasi Kelompok & Angkatan
      if (!row.kelompok) {
        messages.push("Kode/nama kelompok belajar wajib diisi.")
      }
      if (row.angkatan && !doesAngkatanMatchPeriode(row.angkatan, periode.nama)) {
        messages.push(
          `Angkatan "${row.angkatan}" pada baris ini tidak sesuai dengan periode "${periode.nama}".`
        )
      }

      // 3. Validasi Pendaftar di Kelas & Periode Target
      let matched: EnrichedCandidate | undefined
      let ambiguousCandidates: PlacementAmbiguousCandidate[] | undefined

      if (!row.nama && !row.noPendaftaran && !row.selectedPendaftarId) {
        messages.push("Nama peserta wajib diisi.")
      } else if (row.selectedPendaftarId) {
        const picked = eligibleById.get(row.selectedPendaftarId)
        if (picked) {
          matched = picked
        } else {
          const nonEligiblePicked = allById.get(row.selectedPendaftarId)
          if (!nonEligiblePicked) {
            messages.push(
              `Kandidat terpilih tidak ditemukan pada pendaftar kelas ${kelas.nama}.`
            )
          } else if (nonEligiblePicked.akunGenerated || nonEligiblePicked.status === StatusPendaftar.Siswa_Aktif) {
            messages.push(
              `Peserta "${nonEligiblePicked.nama}" sudah aktif menjadi siswa (NIS: ${nonEligiblePicked.siswaNis || "-"}).`
            )
          } else if (nonEligiblePicked.periodeId !== input.periodeId) {
            messages.push(
              `Peserta "${nonEligiblePicked.nama}" terdaftar pada periode lain, bukan ${periode.nama}.`
            )
          } else {
            messages.push(
              `Peserta "${nonEligiblePicked.nama}" berstatus "${getStatusLabel(nonEligiblePicked.status)}" (harus Disetujui).`
            )
          }
        }
      } else if (row.noPendaftaran) {
        const noKey = row.noPendaftaran.toLowerCase()
        const found = eligibleByNomor.get(noKey)
        if (found) {
          matched = found
        } else {
          const others = allByNomor.get(noKey) || []
          if (others.length > 0) {
            const o = others[0]
            if (o.akunGenerated || o.status === StatusPendaftar.Siswa_Aktif) {
              messages.push(
                `No. Pendaftaran ${row.noPendaftaran} (${o.nama}) sudah berstatus Siswa Aktif (NIS: ${o.siswaNis || "-"}).`
              )
            } else if (o.periodeId !== input.periodeId) {
              messages.push(
                `No. Pendaftaran ${row.noPendaftaran} (${o.nama}) terdaftar di periode lain.`
              )
            } else {
              messages.push(
                `No. Pendaftaran ${row.noPendaftaran} (${o.nama}) masih berstatus "${getStatusLabel(o.status)}" (harus Disetujui).`
              )
            }
          } else {
            messages.push(
              `No. Pendaftaran "${row.noPendaftaran}" tidak terdaftar pada kelas ${kelas.nama}.`
            )
          }
        }
      } else {
        const key = normalizeNameKey(row.nama)
        const eligibleMatches = eligibleByNameKey.get(key) || []

        if (eligibleMatches.length === 1) {
          matched = eligibleMatches[0]
        } else if (eligibleMatches.length > 1) {
          // Coba disambiguasi otomatis bila ada kolom WA di file
          const rowWa = row.whatsapp ? normalizePhoneToWA(row.whatsapp) : ""
          const waMatched = rowWa
            ? eligibleMatches.filter((c) => c.waNormalized && c.waNormalized === rowWa)
            : []

          if (waMatched.length === 1) {
            matched = waMatched[0]
          } else {
            ambiguousCandidates = eligibleMatches.map((c) => ({
              pendaftarId: c.id,
              nomorPendaftaran: c.nomorPendaftaran,
              nama: c.nama,
              whatsapp: c.whatsapp,
              thirdInfo: c.thirdInfo,
              approvedAt: c.approvedAtIso,
            }))
          }
        } else {
          // Tidak ditemukan di eligibleMatches — cari alasan spesifik di kelas yang sama
          const nonEligible = otherByNameKey.get(key) || []
          if (nonEligible.length > 0) {
            const samePeriodMatches = nonEligible.filter((c) => c.periodeId === input.periodeId)
            const targetSample = samePeriodMatches[0] || nonEligible[0]
            if (targetSample.akunGenerated || targetSample.status === StatusPendaftar.Siswa_Aktif) {
              messages.push(
                `Peserta "${row.nama}" di kelas ${kelas.nama} sudah berstatus Siswa Aktif (NIS: ${targetSample.siswaNis || "-"}).`
              )
            } else if (targetSample.periodeId !== input.periodeId) {
              messages.push(
                `Peserta "${row.nama}" terdaftar di kelas ${kelas.nama} pada periode lain, bukan ${periode.nama}.`
              )
            } else {
              messages.push(
                `Peserta "${row.nama}" terdaftar di kelas ${kelas.nama}, tetapi statusnya masih "${getStatusLabel(targetSample.status)}" (wajib Disetujui).`
              )
            }
          } else {
            messages.push(
              `Nama "${row.nama}" tidak terdaftar di kelas ${kelas.nama} (${periode.nama}).`
            )
          }
        }
      }

      const status: PlacementPreviewRowResult["status"] =
        messages.length > 0 ? "error" : ambiguousCandidates ? "ambiguous" : "valid"

      return {
        ...row,
        status,
        messages,
        cleanedFields,
        ...(matched
          ? {
              matchedPendaftarId: matched.id,
              matchedNomorPendaftaran: matched.nomorPendaftaran,
              matchedNama: matched.nama,
              matchedWhatsapp: matched.whatsapp,
            }
          : {}),
        ...(ambiguousCandidates ? { ambiguousCandidates } : {}),
      }
    })

    // 4. Cek duplikasi pendaftarId yang sama terpetakan ke >= 2 baris dalam file
    const pendaftarUsageCount = new Map<string, number>()
    for (const r of rowResults) {
      if (r.matchedPendaftarId) {
        pendaftarUsageCount.set(
          r.matchedPendaftarId,
          (pendaftarUsageCount.get(r.matchedPendaftarId) ?? 0) + 1
        )
      }
    }
    for (const r of rowResults) {
      if (r.matchedPendaftarId && (pendaftarUsageCount.get(r.matchedPendaftarId) ?? 0) > 1) {
        r.status = "error"
        r.messages.push(
          `Pendaftar "${r.matchedNama}" (${r.matchedNomorPendaftaran}) muncul lebih dari satu kali dalam file yang sama.`
        )
      }
    }

    // 5. Ringkasan Kelompok Belajar & deteksi konflik periode kelompok eksisting
    const existingGroupByKey = new Map(
      existingClassGroups.map((g) => [g.nama.trim().toLowerCase(), g])
    )

    const groupedRows = new Map<string, PlacementPreviewRowResult[]>()
    for (const r of rowResults) {
      if (!r.kelompok) continue
      const gKey = r.kelompok.trim().toLowerCase()
      if (!groupedRows.has(gKey)) groupedRows.set(gKey, [])
      groupedRows.get(gKey)!.push(r)
    }

    const groupSummaries: PlacementPreviewGroupSummary[] = []
    for (const [gKey, members] of groupedRows.entries()) {
      const displayName = members[0].kelompok
      const existingGroup = existingGroupByKey.get(gKey)
      const firstNis = members.find((m) => m.nis)?.nis || ""

      if (existingGroup) {
        const belongsToOtherPeriod =
          Boolean(existingGroup.periodeId) && existingGroup.periodeId !== input.periodeId
        const existingMemberCount = existingGroup._count.siswaKelompok

        if (belongsToOtherPeriod) {
          const reason = `Kelompok "${existingGroup.nama}" sudah ada di kelas ini pada periode lain.`
          groupSummaries.push({
            nama: existingGroup.nama,
            action: "conflict",
            existingGroupId: existingGroup.id,
            existingMemberCount,
            incomingCount: members.length,
            targetCapacity: existingGroup.kapasitas,
            prefixNis: existingGroup.prefixNis || firstNis,
            conflictReason: reason,
          })
          for (const m of members) {
            m.status = "error"
            m.messages.push(reason)
          }
        } else {
          groupSummaries.push({
            nama: existingGroup.nama,
            action: "append",
            existingGroupId: existingGroup.id,
            existingMemberCount,
            incomingCount: members.length,
            targetCapacity: Math.max(existingGroup.kapasitas, existingMemberCount + members.length),
            prefixNis: existingGroup.prefixNis || firstNis,
          })
        }
      } else {
        groupSummaries.push({
          nama: displayName,
          action: "create",
          existingMemberCount: 0,
          incomingCount: members.length,
          targetCapacity: Math.max(defaultKapasitas, members.length),
          prefixNis: firstNis,
        })
      }
    }

    const validCount = rowResults.filter((r) => r.status === "valid").length
    const ambiguousCount = rowResults.filter((r) => r.status === "ambiguous").length
    const errorCount = rowResults.filter((r) => r.status === "error").length
    const hasGroupConflict = groupSummaries.some((g) => g.action === "conflict")

    return {
      kelas: {
        id: kelas.id,
        nama: kelas.nama,
        kapasitas: kelas.kapasitas,
        biaya: kelas.biaya,
      },
      periode: {
        id: periode.id,
        nama: periode.nama,
        angkatanNumber: extractAngkatanToken(periode.nama),
      },
      sppStartMonthLabel: sppInfo.label,
      summary: {
        totalRows: rowResults.length,
        validCount,
        ambiguousCount,
        errorCount,
        canExecute:
          rowResults.length > 0 &&
          validCount === rowResults.length &&
          ambiguousCount === 0 &&
          errorCount === 0 &&
          !hasGroupConflict,
      },
      groups: groupSummaries,
      rows: rowResults,
    }
  }

  /**
   * Tahap 4 (Pemetaan Otomatis Atomik):
   * Melakukan re-validasi ketat sebelum menulis, lalu membuat kelompok belajar otomatis
   * dan menempatkan seluruh siswa beserta NIS, relasi kelas/kelompok, pembayaran awal, dan audit log.
   */
  static async executePlacementImport(
    input: PlacementExecuteRequest
  ): Promise<PlacementExecuteResponse> {
    if (!input.items || input.items.length === 0) {
      throw new Error("Tidak ada data peserta yang dikirim untuk ditempatkan.")
    }

    const defaultKapasitas = Math.max(1, Math.min(200, Math.trunc(input.defaultKapasitas ?? 10)))

    const cleanedItems = input.items.map((item) => ({
      rowNumber: item.rowNumber,
      nis: cleanNisValue(item.nis),
      pendaftarId: item.pendaftarId.trim(),
      kelompok: cleanKelompokValue(item.kelompok),
      angkatan: item.angkatan ? cleanAngkatanValue(item.angkatan) : "",
    }))

    // Guard keunikan internal payload
    const seenNis = new Set<string>()
    const seenPendaftar = new Set<string>()
    for (const item of cleanedItems) {
      if (!item.nis || !item.pendaftarId || !item.kelompok) {
        throw new Error(`Baris ${item.rowNumber}: NIS, pendaftar, dan kelompok wajib lengkap.`)
      }
      if (seenNis.has(item.nis)) {
        throw new Error(`Duplikat NIS "${item.nis}" dalam antrean penempatan.`)
      }
      if (seenPendaftar.has(item.pendaftarId)) {
        throw new Error(`Duplikat pendaftar pada baris ${item.rowNumber}.`)
      }
      seenNis.add(item.nis)
      seenPendaftar.add(item.pendaftarId)
    }

    const [kelas, periode] = await Promise.all([
      prisma.kelas.findUnique({
        where: { id: input.kelasId },
        select: { id: true, nama: true, biaya: true, formSchema: true },
      }),
      prisma.periodePendaftaran.findUnique({
        where: { id: input.periodeId },
        select: { id: true, nama: true, bulanMulaiSpp: true },
      }),
    ])

    if (!kelas) throw new Error("Kelas target tidak ditemukan")
    if (!periode) throw new Error("Periode / Angkatan target tidak ditemukan")

    const sppInfo = resolveSppStartInfo(periode.bulanMulaiSpp)
    const formSchema = Array.isArray(kelas.formSchema)
      ? (kelas.formSchema as Record<string, unknown>[])
      : []
    const allNis = Array.from(seenNis)
    const allPendaftarIds = Array.from(seenPendaftar)

    // Re-verifikasi ketat anti race-condition terhadap DB
    const [existingSiswa, pendaftarList, existingClassGroups] = await Promise.all([
      prisma.siswa.findMany({
        where: { nis: { in: allNis } },
        select: { nis: true, nama: true },
      }),
      prisma.pendaftarDinamis.findMany({
        where: { id: { in: allPendaftarIds } },
      }),
      prisma.kelompok.findMany({
        where: { kelasId: input.kelasId },
        include: {
          _count: {
            select: {
              siswaKelompok: {
                where: { siswa: { status: { in: ["Aktif", "Cuti"] } } },
              },
            },
          },
        },
      }),
    ])

    if (existingSiswa.length > 0) {
      const sample = existingSiswa[0]
      throw new Error(
        `Eksekusi dibatalkan: NIS "${sample.nis}" sudah terdaftar atas nama ${sample.nama}. Silakan jalankan pengecekan ulang.`
      )
    }

    const pendaftarById = new Map(pendaftarList.map((p) => [p.id, p]))
    for (const item of cleanedItems) {
      if (item.angkatan && !doesAngkatanMatchPeriode(item.angkatan, periode.nama)) {
        throw new Error(
          `Baris ${item.rowNumber}: Angkatan "${item.angkatan}" tidak cocok dengan periode "${periode.nama}".`
        )
      }
      const p = pendaftarById.get(item.pendaftarId)
      if (!p) {
        throw new Error(`Baris ${item.rowNumber}: Data pendaftar tidak ditemukan.`)
      }
      if (p.kelasId !== input.kelasId) {
        throw new Error(
          `Baris ${item.rowNumber}: Pendaftar bukan pendaftar kelas "${kelas.nama}".`
        )
      }
      if (p.periodeId !== input.periodeId) {
        throw new Error(
          `Baris ${item.rowNumber}: Pendaftar tidak berada pada periode "${periode.nama}".`
        )
      }
      if (p.status !== StatusPendaftar.Disetujui || p.akunGenerated) {
        throw new Error(
          `Baris ${item.rowNumber}: Pendaftar harus berstatus "Disetujui" dan belum ditempatkan.`
        )
      }
    }

    // Kelompokkan item berdasarkan nama kelompok
    const itemsByGroupKey = new Map<string, typeof cleanedItems>()
    for (const item of cleanedItems) {
      const key = item.kelompok.trim().toLowerCase()
      if (!itemsByGroupKey.has(key)) itemsByGroupKey.set(key, [])
      itemsByGroupKey.get(key)!.push(item)
    }

    const existingGroupByKey = new Map(
      existingClassGroups.map((g) => [g.nama.trim().toLowerCase(), g])
    )

    for (const [gKey] of itemsByGroupKey.entries()) {
      const existing = existingGroupByKey.get(gKey)
      if (existing && existing.periodeId && existing.periodeId !== input.periodeId) {
        throw new Error(
          `Kelompok "${existing.nama}" sudah ada di kelas ini pada periode lain.`
        )
      }
    }

    // Tahap 4A: Buat / perbarui Kelompok Belajar secara atomik
    let createdGroupsCount = 0
    let updatedGroupsCount = 0
    const createdGroupIds: string[] = []
    const resolvedGroupByKey = new Map<string, { id: string; nama: string }>()

    await prisma.$transaction(async (tx) => {
      for (const [gKey, members] of itemsByGroupKey.entries()) {
        const existing = existingGroupByKey.get(gKey)
        if (existing) {
          const nextCapacity = Math.max(
            existing.kapasitas,
            existing._count.siswaKelompok + members.length
          )
          const updated = await tx.kelompok.update({
            where: { id: existing.id },
            data: {
              kapasitas: nextCapacity,
              lastSeq: Math.max(1, existing.lastSeq || 1) + members.length,
              ...(existing.prefixNis ? {} : { prefixNis: members[0].nis }),
              ...(existing.periodeId ? {} : { periodeId: input.periodeId }),
            },
          })
          resolvedGroupByKey.set(gKey, { id: updated.id, nama: updated.nama })
          updatedGroupsCount++
        } else {
          const created = await tx.kelompok.create({
            data: {
              kelasId: input.kelasId,
              periodeId: input.periodeId,
              nama: members[0].kelompok,
              deskripsi: "",
              jadwal: [],
              kapasitas: Math.max(defaultKapasitas, members.length),
              prefixNis: members[0].nis,
              lastSeq: members.length + 1,
            },
          })
          resolvedGroupByKey.set(gKey, { id: created.id, nama: created.nama })
          createdGroupIds.push(created.id)
          createdGroupsCount++
        }
      }
    })

    // Tahap 4B: Penempatan Siswa + Pembayaran Awal + Audit Log per Chunk (Batch 100)
    const dateCode = sppInfo.now.toISOString().slice(0, 10).replace(/-/g, "")
    const usedPaymentIds = new Set<string>()
    const placedResults: PlacementExecuteResponse["results"] = []
    const createdPaymentIds: string[] = []
    const createdNisList: string[] = []
    const revertedPendaftarIds: string[] = []
    const CHUNK_SIZE = 100

    for (let offset = 0; offset < cleanedItems.length; offset += CHUNK_SIZE) {
      const chunk = cleanedItems.slice(offset, offset + CHUNK_SIZE)

      const siswaBatch: Array<Parameters<typeof prisma.siswa.create>[0]["data"]> = []
      const siswaKelasBatch: Array<{ siswaNis: string; kelasId: string }> = []
      const siswaKelompokBatch: Array<{ siswaNis: string; kelompokId: string }> = []
      const pembayaranBatch: Array<{
        id: string
        nis: string
        total: number
        keterangan: string
        tanggal: Date
        buktiPath: string | null
        pengirim: string
        catatan: string
        status: StatusPembayaran
        validatedBy: string
        validatedAt: Date
      }> = []
      const detailPembayaranBatch: Array<{
        pembayaranId: string
        item: string
        bulan: string
        tahun: number
        nominal: number
        kelasId: string
      }> = []
      const auditBatch: Array<{
        action: string
        pembayaranId: string
        nis: string
        performedByName: string
        performedByEmail: string
        catatan: string
      }> = []
      const pendaftarUpdates: Array<{ id: string; nis: string }> = []

      for (let i = 0; i < chunk.length; i++) {
        const item = chunk[i]
        const p = pendaftarById.get(item.pendaftarId)!
        const groupInfo = resolvedGroupByKey.get(item.kelompok.trim().toLowerCase())!
        const rawData = (p.formData as Record<string, unknown>) || {}
        const extracted = extractStudentProfileFromFormData(formSchema, rawData)
        const nama = extracted.nama || `Siswa ${item.nis}`
        const genderEnum =
          extracted.jenisKelamin === "Perempuan" ? Gender.Perempuan : Gender.Laki_laki

        const nominalSpp = p.biaya > 0 ? p.biaya : (kelas.biaya ?? 150000)
        const regSuffix = p.id.replace(/-/g, "").slice(0, 8).toUpperCase()
        let paymentId = `TRX-REG-${dateCode}-${regSuffix}`
        if (usedPaymentIds.has(paymentId)) {
          paymentId = `TRX-REG-${dateCode}-${regSuffix}-${offset + i}`
        }
        usedPaymentIds.add(paymentId)

        const paymentDate = p.submittedAt || p.approvedAt || sppInfo.now
        const validatorName = p.approvedBy || "Admin"
        const nomorReg = formatNomorPendaftaran(p.nomorPendaftaran, p.id, p.createdAt)

        siswaBatch.push({
          nis: item.nis,
          nama,
          status: StatusSiswa.Aktif,
          tanggalDaftar: sppInfo.todayDateOnly,
          bulanMulaiSpp: sppInfo.bulanMulaiSpp,
          whatsapp: extracted.whatsapp,
          jenisKelamin: genderEnum,
          ttl: extracted.ttl,
          alamat: extracted.alamat,
          namaAyah: extracted.namaAyah || null,
          hpAyah: extracted.hpAyah || null,
          namaIbu: extracted.namaIbu || null,
          hpIbu: extracted.hpIbu || null,
          formData: p.formData ?? {},
          periodeId: p.periodeId,
        })

        siswaKelasBatch.push({
          siswaNis: item.nis,
          kelasId: kelas.id,
        })

        siswaKelompokBatch.push({
          siswaNis: item.nis,
          kelompokId: groupInfo.id,
        })

        pembayaranBatch.push({
          id: paymentId,
          nis: item.nis,
          total: nominalSpp,
          keterangan: `Pembayaran Pendaftaran & SPP ${sppInfo.label}`,
          tanggal: paymentDate,
          buktiPath: p.buktiPath || null,
          pengirim: nama,
          catatan: `Otomatis tercatat dari penempatan massal ${nomorReg} (${kelas.nama} - ${groupInfo.nama})`,
          status: StatusPembayaran.Tervalidasi,
          validatedBy: validatorName,
          validatedAt: p.approvedAt || sppInfo.now,
        })

        detailPembayaranBatch.push({
          pembayaranId: paymentId,
          item: `SPP ${sppInfo.initialMonthName}`,
          bulan: sppInfo.initialMonthName,
          tahun: sppInfo.initialYear,
          nominal: nominalSpp,
          kelasId: kelas.id,
        })

        auditBatch.push({
          action: "validate_pembayaran",
          pembayaranId: paymentId,
          nis: item.nis,
          performedByName: validatorName,
          performedByEmail: validatorName.includes("@") ? validatorName : "admin@tahsin.com",
          catatan: `Validasi otomatis dari impor penempatan kelompok ${nomorReg}`,
        })

        pendaftarUpdates.push({ id: p.id, nis: item.nis })
        createdPaymentIds.push(paymentId)
        createdNisList.push(item.nis)
        revertedPendaftarIds.push(p.id)
        placedResults.push({
          nis: item.nis,
          nama,
          kelompok: groupInfo.nama,
          pendaftarId: p.id,
        })
      }

      await prisma.$transaction(
        async (tx) => {
          await tx.siswa.createMany({ data: siswaBatch })
          await tx.siswaKelas.createMany({ data: siswaKelasBatch })
          await tx.siswaKelompok.createMany({ data: siswaKelompokBatch })
          await tx.pembayaran.createMany({ data: pembayaranBatch })
          await tx.detailPembayaran.createMany({ data: detailPembayaranBatch })
          await tx.auditLog.createMany({ data: auditBatch })

          await Promise.all(
            pendaftarUpdates.map((u) =>
              tx.pendaftarDinamis.update({
                where: { id: u.id },
                data: {
                  status: StatusPendaftar.Siswa_Aktif,
                  akunGenerated: true,
                  siswaNis: u.nis,
                  akunAt: sppInfo.now,
                },
              })
            )
          )
        },
        { maxWait: 10_000, timeout: 30_000 }
      )
    }

    return {
      ok: true,
      placedCount: placedResults.length,
      createdGroupsCount,
      updatedGroupsCount,
      sppStartMonthLabel: sppInfo.label,
      rollbackPayload: {
        createdGroupIds,
        nisList: createdNisList,
        paymentIds: createdPaymentIds,
        pendaftarIds: revertedPendaftarIds,
      },
      results: placedResults,
    }
  }

  /**
   * Mengembalikan hasil penempatan batch terakhir secara atomik jika admin salah input:
   * menghapus siswa, catatan SPP otomatis batch ini, log audit terkait, kelompok baru yang kosong,
   * serta mengembalikan pendaftar ke status Disetujui agar bisa diinput ulang.
   */
  static async rollbackPlacementImport(
    input: PlacementRollbackPayload
  ): Promise<PlacementRollbackResponse> {
    const nisList = Array.from(new Set(input.nisList.filter(Boolean)))
    const paymentIds = Array.from(new Set(input.paymentIds.filter(Boolean)))
    const pendaftarIds = Array.from(new Set(input.pendaftarIds.filter(Boolean)))
    const createdGroupIds = Array.from(new Set(input.createdGroupIds.filter(Boolean)))

    if (nisList.length === 0) {
      throw new Error("Tidak ada data siswa pada batch ini untuk dikembalikan.")
    }

    return prisma.$transaction(
      async (tx) => {
        // Guard: cegah rollback jika sudah ada pembayaran lain di luar transaksi awal batch ini
        const extraPayments = await tx.pembayaran.count({
          where: {
            nis: { in: nisList },
            ...(paymentIds.length > 0 ? { id: { notIn: paymentIds } } : {}),
          },
        })
        if (extraPayments > 0) {
          throw new Error(
            "Sebagian siswa pada batch ini sudah memiliki transaksi pembayaran baru setelah penempatan sehingga tidak dapat dikembalikan otomatis."
          )
        }

        if (pendaftarIds.length > 0) {
          await tx.pendaftarDinamis.updateMany({
            where: {
              id: { in: pendaftarIds },
              siswaNis: { in: nisList },
            },
            data: {
              status: StatusPendaftar.Disetujui,
              akunGenerated: false,
              siswaNis: null,
              akunAt: null,
            },
          })
        }

        await tx.auditLog.deleteMany({
          where: {
            OR: [
              ...(paymentIds.length > 0 ? [{ pembayaranId: { in: paymentIds } }] : []),
              { nis: { in: nisList } },
            ],
          },
        })

        let deletedPaymentsCount = 0
        if (paymentIds.length > 0) {
          const deletedPays = await tx.pembayaran.deleteMany({
            where: { id: { in: paymentIds } },
          })
          deletedPaymentsCount = deletedPays.count
        }

        const deletedSiswas = await tx.siswa.deleteMany({
          where: { nis: { in: nisList } },
        })

        let deletedGroupsCount = 0
        if (createdGroupIds.length > 0) {
          const deletedGroups = await tx.kelompok.deleteMany({
            where: {
              id: { in: createdGroupIds },
              siswaKelompok: { none: {} },
            },
          })
          deletedGroupsCount = deletedGroups.count
        }

        return {
          ok: true,
          revertedStudentsCount: deletedSiswas.count,
          deletedGroupsCount,
          deletedPaymentsCount,
        }
      },
      { maxWait: 10_000, timeout: 30_000 }
    )
  }
}
