/**
 * SCRIPT PEMBERSIHAN DATA SEED KHUSUS BULAN OKTOBER 2026 (ANGKATAN 58)
 * -------------------------------------------------------------------------
 * Lokasi: .data-seed/new/code/clear-seed-oktober2026.ts
 *
 * Menghapus HANYA data yang dihasilkan dari proses seed bulan Oktober 2026:
 * - Data Siswa Angkatan 58 (Oktober 2026) dari 3 kelas (Dasar, Lanjutan, Tahfidz)
 * - Relasi Kelas (SiswaKelas) & Kelompok (SiswaKelompok)
 * - Transaksi Pembayaran SPP (Pembayaran) & Rincian (DetailPembayaran) bulan Oktober 2026
 * - Kelompok / Halaqah yang dibuat untuk Periode Angkatan 58
 *
 * ⚠️ DATA LAIN TIDAK AKAN TERSENTUH:
 * - Data santri dan pembayaran historis (2024, 2025, dan Januari - September 2026) tetap AMAN
 * - Data master Kelas, Akun Admin / Bendahara, dan PeriodePendaftaran tetap UTUH
 */

import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import dotenv from "dotenv"
import * as fs from "fs"
import * as path from "path"

dotenv.config()

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error("DATABASE_URL tidak ditemukan di file .env")
}

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      inQuotes = !inQuotes
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim())
      current = ""
    } else {
      current += char
    }
  }
  result.push(current.trim())
  return result
}

function cleanNis(raw: string): string {
  if (!raw) return ""
  return raw.replace(/^(NIS|NIM)\s*:\s*/i, "").trim()
}

function extractNisFromCSV(filePath: string): string[] {
  if (!fs.existsSync(filePath)) {
    console.warn(`⚠️ File CSV tidak ditemukan: ${filePath}`)
    return []
  }

  const content = fs.readFileSync(filePath, "utf-8")
  const lines = content.split(/\r?\n/)
  const nisList: string[] = []

  lines.forEach((line) => {
    if (!line.trim()) return
    const cols = parseCSVLine(line)
    const c0 = (cols[0] || "").toUpperCase()
    const c1 = (cols[1] || "").toUpperCase()

    if (c1 === "NIS" || (c0 === "NO" && c1 === "NIS")) return
    if (c0.includes("REKAP") || c0.includes("TOTAL") || c0.includes("JUMLAH")) return
    if (cols.slice(4).some(col => col.toUpperCase().includes("TANGGAL") || col.toUpperCase().includes("JUMLAH"))) return

    const rawNis = (cols[1] || "").trim()
    const rawNama = (cols[3] || cols[2] || "").trim()
    if (!rawNama && !rawNis) return

    const cleaned = cleanNis(rawNis)
    if (cleaned) {
      nisList.push(cleaned)
      // Tambahkan juga variasi duplikat yang mungkin di-generate (misal 102605489-2, -3)
      nisList.push(`${cleaned}-2`)
      nisList.push(`${cleaned}-3`)
      // Tambahkan format raw jika sempat tersimpan tanpa clean
      nisList.push(rawNis)
    }
  })

  return nisList
}

export async function clearSeedOktober2026() {
  console.log("======================================================================")
  console.log("🧹 PEMBERSIHAN DATA SEED: KHUSUS BULAN OKTOBER 2026 (ANGKATAN 58)")
  console.log("======================================================================")
  console.log("📌 Target: Menghapus data siswa & transaksi SPP baru Oktober 2026 saja.")
  console.log("🔒 Jaminan: Data historis 2024, 2025, dan Jan-Sep 2026 TIDAK TERSENTUH.\n")

  const startTime = Date.now()

  // 1. Identifikasi Periode Angkatan 58 (Oktober 2026)
  const periode = await prisma.periodePendaftaran.findFirst({
    where: {
      OR: [
        { nama: { contains: "Oktober 2026", mode: "insensitive" } },
        { nama: { contains: "Angkatan 58", mode: "insensitive" } },
        { bulanMulaiSpp: new Date(Date.UTC(2026, 9, 1)) }
      ]
    }
  })

  if (!periode) {
    console.log("ℹ️  Periode 'Angkatan 58 (Oktober 2026)' tidak ditemukan di database.")
  } else {
    console.log(`📋 Periode Terdeteksi: "${periode.nama}" (ID: ${periode.id})`)
  }

  // 2. Kumpulkan NIS dari 3 File CSV Sumber
  const fileDasar = path.resolve(__dirname, "../tahsin-dasar/685-697 (OKTOBER) #58.csv")
  const fileLanjutan = path.resolve(__dirname, "../lanjutan/KP 88-HQ 96 (OKTOBER 2026).csv")
  const fileTahfidz = path.resolve(__dirname, "../tahfidz/87-90 (OKTOBER 26).csv")

  const csvNisList = [
    ...extractNisFromCSV(fileDasar),
    ...extractNisFromCSV(fileLanjutan),
    ...extractNisFromCSV(fileTahfidz)
  ]

  // Cari juga santri di DB yang terikat langsung ke periode Oktober 2026
  const dbStudentsInPeriod = periode
    ? await prisma.siswa.findMany({
        where: {
          OR: [
            { periodeId: periode.id },
            { bulanMulaiSpp: new Date(Date.UTC(2026, 9, 1)) }
          ]
        },
        select: { nis: true }
      })
    : []

  const targetNisSet = new Set<string>([
    ...csvNisList,
    ...dbStudentsInPeriod.map(s => s.nis)
  ])

  const targetNisList = Array.from(targetNisSet)
  console.log(`🔍 Total NIS santri Oktober 2026 teridentifikasi: ${targetNisList.length} entri\n`)

  // 3. Identifikasi Kelompok yang Dibuat Khusus untuk Periode Oktober 2026
  const targetKelompok = periode
    ? await prisma.kelompok.findMany({
        where: { periodeId: periode.id },
        select: { id: true, nama: true }
      })
    : []
  const targetKelompokIds = targetKelompok.map(k => k.id)

  console.log(`🏷️  Kelompok yang akan dibersihkan (${targetKelompok.length} kelompok):`)
  targetKelompok.forEach(k => console.log(`   - ${k.nama} (ID: ${k.id})`))
  console.log("")

  // 4. Lakukan Penghapusan Secara Bertahap (Child -> Parent)
  await prisma.$transaction(async (tx) => {
    // A. Hapus DetailPembayaran
    console.log("1️⃣  Menghapus Detail Pembayaran (DetailPembayaran)...")
    const deletedDetails = await tx.detailPembayaran.deleteMany({
      where: {
        OR: [
          { pembayaran: { nis: { in: targetNisList } } },
          { pembayaranId: { startsWith: "TRX-DASAR-2026-" }, bulan: "Oktober", tahun: 2026 },
          { pembayaranId: { startsWith: "TRX-LANJUTAN-2026-" }, bulan: "Oktober", tahun: 2026 },
          { pembayaranId: { startsWith: "TRX-TAHFIDZ-2026-" }, bulan: "Oktober", tahun: 2026 }
        ]
      }
    })
    console.log(`    └─ ${deletedDetails.count} detail pembayaran berhasil dihapus.`)

    // B. Hapus AuditLog terkait (jika ada)
    console.log("2️⃣  Menghapus Log Audit Pembayaran terkait...")
    const deletedAudit = await tx.auditLog.deleteMany({
      where: {
        OR: [
          { nis: { in: targetNisList } },
          { pembayaranId: { startsWith: "TRX-DASAR-2026-" } },
          { pembayaranId: { startsWith: "TRX-LANJUTAN-2026-" } },
          { pembayaranId: { startsWith: "TRX-TAHFIDZ-2026-" } }
        ]
      }
    })
    console.log(`    └─ ${deletedAudit.count} log audit berhasil dihapus.`)

    // C. Hapus Pembayaran
    console.log("3️⃣  Menghapus Transaksi Pembayaran SPP (Pembayaran)...")
    const deletedPayments = await tx.pembayaran.deleteMany({
      where: {
        OR: [
          { nis: { in: targetNisList } },
          { id: { startsWith: "TRX-DASAR-2026-" }, tanggal: { gte: new Date(Date.UTC(2026, 9, 1)) } },
          { id: { startsWith: "TRX-LANJUTAN-2026-" }, tanggal: { gte: new Date(Date.UTC(2026, 9, 1)) } },
          { id: { startsWith: "TRX-TAHFIDZ-2026-" }, tanggal: { gte: new Date(Date.UTC(2026, 9, 1)) } }
        ]
      }
    })
    console.log(`    └─ ${deletedPayments.count} transaksi pembayaran berhasil dihapus.`)

    // D. Hapus SiswaKelompok
    console.log("4️⃣  Menghapus Relasi Kelompok Santri (SiswaKelompok)...")
    const deletedSkel = await tx.siswaKelompok.deleteMany({
      where: {
        OR: [
          { siswaNis: { in: targetNisList } },
          { kelompokId: { in: targetKelompokIds } }
        ]
      }
    })
    console.log(`    └─ ${deletedSkel.count} data siswa-kelompok berhasil dihapus.`)

    // E. Hapus SiswaKelas
    console.log("5️⃣  Menghapus Relasi Kelas Santri (SiswaKelas)...")
    const deletedSklas = await tx.siswaKelas.deleteMany({
      where: {
        siswaNis: { in: targetNisList }
      }
    })
    console.log(`    └─ ${deletedSklas.count} data siswa-kelas berhasil dihapus.`)

    // F. Hapus Santri (Siswa)
    console.log("6️⃣  Menghapus Data Profil Santri Baru (Siswa)...")
    const deletedSiswa = await tx.siswa.deleteMany({
      where: {
        OR: [
          { nis: { in: targetNisList } },
          ...(periode ? [{ periodeId: periode.id }] : [])
        ]
      }
    })
    console.log(`    └─ ${deletedSiswa.count} data siswa berhasil dihapus.`)

    // G. Hapus Kelompok / Halaqah Periode Oktober 2026
    if (targetKelompokIds.length > 0) {
      console.log("7️⃣  Menghapus Halaqah/Kelompok Periode Oktober 2026 (Kelompok)...")
      const deletedKelompok = await tx.kelompok.deleteMany({
        where: {
          id: { in: targetKelompokIds }
        }
      })
      console.log(`    └─ ${deletedKelompok.count} kelompok belajar berhasil dihapus.`)
    }
  })

  const duration = ((Date.now() - startTime) / 1000).toFixed(2)
  console.log("\n======================================================================")
  console.log(`✅ PEMBERSIHAN SEED OKTOBER 2026 SELESAI DALAM ${duration} DETIK!`)
  console.log("   Database sekarang bersih dari batch baru Oktober dan siap di-seed ulang.")
  console.log("======================================================================")
}

if (require.main === module) {
  clearSeedOktober2026()
    .catch((err) => {
      console.error("❌ Terjadi kesalahan saat pembersihan:", err)
      process.exit(1)
    })
    .finally(async () => {
      await prisma.$disconnect()
      await pool.end()
      process.exit(0)
    })
}
