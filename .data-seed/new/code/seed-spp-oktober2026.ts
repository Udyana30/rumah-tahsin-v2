/**
 * SCRIPT KHUSUS SINKRONISASI / INJEKSI DATA PEMBAYARAN SPP OKTOBER 2026
 * -------------------------------------------------------------------------
 * Lokasi: .data-seed/new/code/seed-spp-oktober2026.ts
 *
 * Tujuan:
 * Menambahkan data fisik kuitansi SPP (tabel `pembayaran` & `detail_pembayaran`)
 * untuk santri bulan Oktober 2026 yang datanya SUDAH ada di database
 * TANPA melakukan seed ulang siswa atau kelompok (MENCEGAH REDUNDANSI).
 *
 * Cara Menjalankan:
 * - Seluruh Kelas:  npx tsx .data-seed/new/code/seed-spp-oktober2026.ts
 *   Atau:           npm run seed:new:spp
 * - Kelas Tertentu: npx tsx .data-seed/new/code/seed-spp-oktober2026.ts dasar
 *                   npx tsx .data-seed/new/code/seed-spp-oktober2026.ts lanjutan
 *                   npx tsx .data-seed/new/code/seed-spp-oktober2026.ts tahfidz
 */

import { PrismaClient, StatusPembayaran } from "@prisma/client"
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

const MONTH_MAP: Record<string, number> = {
  JANUARI: 1, FEBRUARI: 2, FERBUARI: 2, MARET: 3, APRIL: 4,
  MEI: 5, JUNI: 6, JULI: 7, AGUSTUS: 8,
  SEPTEMBER: 9, OKTOBER: 10, NOVEMBER: 11, DESEMBER: 12
}

const MONTH_NAMES_ID = [
  "", "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
]

const SHORT_MONTH_MAP: Record<string, number> = {
  jan: 1, feb: 2, fer: 2, mar: 3, apr: 4, mei: 5, jun: 6, juni: 6,
  jul: 7, juli: 7, ags: 8, agu: 8, sep: 9, okt: 10, nov: 11, des: 12
}

interface MonthColMap {
  colIdx: number
  monthName: string
  monthNum: number
  year: number
}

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

function parseTransactionDate(dateStr: string, targetMonthNum: number, targetYear: number): Date {
  const clean = dateStr.trim().toLowerCase()
  const dayMatch = clean.match(/\d+/)
  const day = dayMatch ? parseInt(dayMatch[0], 10) : 1

  let txMonthNum = targetMonthNum
  for (const [key, val] of Object.entries(SHORT_MONTH_MAP)) {
    if (clean.includes(key)) {
      txMonthNum = val
      break
    }
  }

  let txYear = targetYear
  if (targetMonthNum === 12 && txMonthNum <= 2) {
    txYear = targetYear + 1
  } else if (targetMonthNum <= 2 && txMonthNum >= 11) {
    txYear = targetYear - 1
  }

  const validDay = Math.min(Math.max(day, 1), 28)
  return new Date(Date.UTC(txYear, txMonthNum - 1, validDay, 7, 0, 0))
}

interface SyncClassConfig {
  name: string
  classCode: string
  classQueries: Array<{ slug?: string; nama?: string }>
  csvRelativePath: string
  batchYear: number
  batchMonth: number
}

const CLASS_CONFIGS: SyncClassConfig[] = [
  {
    name: "Tahsin Dasar",
    classCode: "DASAR",
    classQueries: [{ slug: "tahsin-dasar" }, { nama: "Tahsin Dasar" }],
    csvRelativePath: "../tahsin-dasar/685-697 (OKTOBER) #58.csv",
    batchYear: 2026,
    batchMonth: 10
  },
  {
    name: "Kelas Lanjutan",
    classCode: "LANJUTAN",
    classQueries: [{ slug: "kelas-lanjutan" }, { nama: "Kelas Lanjutan" }],
    csvRelativePath: "../lanjutan/KP 88-HQ 96 (OKTOBER 2026).csv",
    batchYear: 2026,
    batchMonth: 10
  },
  {
    name: "Tahsin Tahfidz",
    classCode: "TAHFIDZ",
    classQueries: [
      { slug: "tahsin-tahfidz" },
      { slug: "kelas-tahfidz" },
      { nama: "Tahsin Tahfidz" },
      { nama: "Kelas Tahfidz" }
    ],
    csvRelativePath: "../tahfidz/87-90 (OKTOBER 26).csv",
    batchYear: 2026,
    batchMonth: 10
  }
]

async function syncClassSpp(config: SyncClassConfig) {
  console.log("==========================================================")
  console.log(`💳 SINKRONISASI SPP: ${config.name.toUpperCase()} (OKTOBER 2026)`)
  console.log("==========================================================")

  const filePath = path.resolve(__dirname, config.csvRelativePath)
  if (!fs.existsSync(filePath)) {
    console.error(`❌ File CSV tidak ditemukan: ${filePath}`)
    return
  }

  // 1. Cari data kelas di database
  const targetKelas = await prisma.kelas.findFirst({
    where: { OR: config.classQueries }
  })

  if (!targetKelas) {
    console.error(`❌ Data master kelas "${config.name}" belum ada di database. Silakan pastikan kelas sudah terdaftar.`)
    return
  }

  console.log(`🏫 Menggunakan Data Kelas: ${targetKelas.nama} (ID: ${targetKelas.id})`)
  console.log(`📄 Membaca CSV: ${path.basename(filePath)}`)

  const content = fs.readFileSync(filePath, "utf-8")
  const lines = content.split(/\r?\n/)

  let currentMonthCols: MonthColMap[] = []
  let colIndices = {
    nis: 1,
    wa: -1,
    nama: 3,
    kelompok: 4,
    monthStart: -1
  }

  const processedNisMap = new Map<string, string>()
  let totalSiswaDiproses = 0
  let totalPembayaranDisinkron = 0
  let totalNominalDisinkron = 0
  let totalSiswaTanpaBayar = 0

  for (let i = 0; i < lines.length; i++) {
    const lineStr = lines[i].trim()
    if (!lineStr) continue
    const cols = parseCSVLine(lineStr)
    const c0 = (cols[0] || "").toUpperCase()
    const c1 = (cols[1] || "").toUpperCase()

    // 1. Baris Header Kolom
    if (c0.includes("REKAP") || c0.includes("TOTAL") || c0.includes("JUMLAH") || c1 === "NIS" || (c0 === "NO" && c1 === "NIS") || cols.some(c => c.toUpperCase() === "NIS")) {
      if (c1 === "NIS" || (c0 === "NO" && c1 === "NIS") || cols.some(c => c.toUpperCase() === "NIS")) {
        colIndices = {
          nis: 1,
          wa: -1,
          nama: 3,
          kelompok: 4,
          monthStart: -1
        }
        cols.forEach((col, idx) => {
          const u = col.trim().toUpperCase()
          if (u === "NIS") colIndices.nis = idx
          else if (u.includes("WA") || u.includes("WHATSAPP") || u.includes("HP") || u.includes("KONTAK")) colIndices.wa = idx
          else if (u === "NAMA" || u.includes("NAMA SANTRI")) colIndices.nama = idx
          else if (u === "KELOMPOK" || u.includes("HALAQAH")) colIndices.kelompok = idx
          else if (MONTH_MAP[u]) {
            if (colIndices.monthStart === -1 || idx < colIndices.monthStart) {
              colIndices.monthStart = idx
            }
          }
        })

        const monthCols: MonthColMap[] = []
        let curYear = config.batchYear
        let prevMonthNum = 0

        if (colIndices.monthStart !== -1) {
          for (let cIdx = colIndices.monthStart; cIdx < cols.length; cIdx += 2) {
            const rawMName = cols[cIdx]?.trim().toUpperCase()
            if (!rawMName || !MONTH_MAP[rawMName]) continue
            const monthNum = MONTH_MAP[rawMName]
            if (prevMonthNum > 0 && monthNum < prevMonthNum) {
              curYear++
            }
            prevMonthNum = monthNum

            monthCols.push({
              colIdx: cIdx,
              monthName: MONTH_NAMES_ID[monthNum],
              monthNum,
              year: curYear
            })
          }
        }
        if (monthCols.length > 0) currentMonthCols = monthCols
      }
      continue
    }

    // 2. Baris sub-header tanggal & jumlah
    if (cols.slice(4).some(col => col.toUpperCase().includes("TANGGAL") || col.toUpperCase().includes("JUMLAH"))) {
      continue
    }

    // 3. Baris Data Santri
    const rawNis = (cols[colIndices.nis] || "").trim()
    const rawNama = (cols[colIndices.nama] || "").trim()
    if (!rawNama && !rawNis) continue

    let finalNis = cleanNis(rawNis)
    if (!finalNis) {
      const rawKelompok = (cols[colIndices.kelompok] || "").trim()
      const prefix = rawKelompok.replace(/\s+/g, "").toUpperCase() || "D"
      finalNis = `${prefix}-${String(i).padStart(2, "0")}`
    }

    // Menangani NIS duplikat dari CSV sesuai aturan seeder sebelumnya
    let uniqueNis = finalNis
    let dupCount = 1
    if (processedNisMap.has(uniqueNis)) {
      const prevName = processedNisMap.get(uniqueNis)
      if (prevName?.toLowerCase() !== rawNama.toLowerCase()) {
        while (processedNisMap.has(uniqueNis)) {
          dupCount++
          uniqueNis = `${finalNis}-${dupCount}`
        }
      }
    }
    processedNisMap.set(uniqueNis, rawNama)

    // Cari santri yang sudah ada di database (MURNI READ, TIDAK CREATE SISWA BARU)
    let student = await prisma.siswa.findUnique({
      where: { nis: uniqueNis }
    })

    if (!student && uniqueNis !== finalNis) {
      student = await prisma.siswa.findUnique({
        where: { nis: finalNis }
      })
    }

    if (!student) {
      // Fallback pencarian berdasarkan nama dan kelas
      student = await prisma.siswa.findFirst({
        where: {
          nama: { equals: rawNama, mode: "insensitive" },
          siswaKelas: { some: { kelasId: targetKelas.id } }
        }
      })
    }

    if (!student) {
      console.log(`   ⚠️ Santri "${rawNama}" (NIS: ${uniqueNis}) belum ada di DB. Dilewati (hanya sinkron siswa yang sudah terdaftar).`)
      continue
    }

    totalSiswaDiproses++
    let santriPunyaBayar = false

    // 4. Masukkan Pembayaran SPP (MURNI UPSERT PEMBAYARAN, TIDAK MENGUBAH DATA SISWA)
    for (const mCol of currentMonthCols) {
      const dateStr = cols[mCol.colIdx]?.trim()
      const amountStr = cols[mCol.colIdx + 1]?.trim()
      if (!dateStr || dateStr.toUpperCase().includes("BELUM") || dateStr.toUpperCase().includes("CUTI") || dateStr === "-") {
        continue
      }

      let nominal = parseInt(amountStr.replace(/[^0-9]/g, ""), 10)
      if (isNaN(nominal) || nominal <= 0) {
        nominal = targetKelas.biaya || 150000
      }

      const txDate = parseTransactionDate(dateStr, mCol.monthNum, mCol.year)
      const paymentId = `TRX-${config.classCode}-2026-${student.nis}-${mCol.year}-${String(mCol.monthNum).padStart(2, "0")}`

      // Upsert Pembayaran (Induk Transaksi)
      const payment = await prisma.pembayaran.upsert({
        where: { id: paymentId },
        update: {
          nis: student.nis,
          total: nominal,
          tanggal: txDate,
          keterangan: `Pembayaran SPP ${mCol.monthName} ${mCol.year}`,
          pengirim: student.nama,
          status: StatusPembayaran.Tervalidasi,
          validatedBy: "admin@tahsin.com",
          validatedAt: txDate
        },
        create: {
          id: paymentId,
          nis: student.nis,
          total: nominal,
          tanggal: txDate,
          keterangan: `Pembayaran SPP ${mCol.monthName} ${mCol.year}`,
          pengirim: student.nama,
          catatan: `Sinkronisasi SPP batch baru ${config.name} Oktober 2026`,
          status: StatusPembayaran.Tervalidasi,
          validatedBy: "admin@tahsin.com",
          validatedAt: txDate
        }
      })

      // Upsert Detail Pembayaran (Rincian Item SPP)
      await prisma.detailPembayaran.upsert({
        where: {
          pembayaranId_bulan_tahun: {
            pembayaranId: payment.id,
            bulan: mCol.monthName,
            tahun: mCol.year
          }
        },
        update: {
          item: `SPP ${mCol.monthName}`,
          nominal,
          kelasId: targetKelas.id
        },
        create: {
          pembayaranId: payment.id,
          item: `SPP ${mCol.monthName}`,
          bulan: mCol.monthName,
          tahun: mCol.year,
          nominal,
          kelasId: targetKelas.id
        }
      })

      totalPembayaranDisinkron++
      totalNominalDisinkron += nominal
      santriPunyaBayar = true
    }

    if (!santriPunyaBayar) {
      totalSiswaTanpaBayar++
    }
  }

  console.log(`\n✅ Hasil Sinkronisasi SPP: ${config.name}`)
  console.log(`   ├─ Santri Terdaftar di DB : ${totalSiswaDiproses} Santri`)
  console.log(`   ├─ Transaksi SPP Lengkap  : ${totalPembayaranDisinkron} Kuitansi`)
  console.log(`   ├─ Total Nominal SPP      : Rp ${totalNominalDisinkron.toLocaleString("id-ID")}`)
  console.log(`   └─ Santri Tanpa Bayar CSV : ${totalSiswaTanpaBayar} Santri\n`)
}

export async function runSyncSppOktober2026() {
  const targetArg = (process.argv[2] || "all").toLowerCase().trim()

  console.log("======================================================================")
  console.log("⚡ SINKRONISASI KHUSUS DATA DETAIL SPP (OKTOBER 2026)")
  console.log(`📌 Mode Target: ${targetArg.toUpperCase()}`)
  console.log("======================================================================\n")

  const startTime = Date.now()

  try {
    if (targetArg === "dasar" || targetArg === "tahsin-dasar") {
      await syncClassSpp(CLASS_CONFIGS[0])
    } else if (targetArg === "lanjutan" || targetArg === "kelas-lanjutan") {
      await syncClassSpp(CLASS_CONFIGS[1])
    } else if (targetArg === "tahfidz" || targetArg === "tahsin-tahfidz") {
      await syncClassSpp(CLASS_CONFIGS[2])
    } else if (targetArg === "all" || targetArg === "semua") {
      for (const conf of CLASS_CONFIGS) {
        await syncClassSpp(conf)
      }
    } else {
      console.error(`❌ Target "${targetArg}" tidak valid. Pilihan: all, dasar, lanjutan, tahfidz`)
      process.exit(1)
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2)
    console.log("======================================================================")
    console.log(`🎉 SELURUH DATA DETAIL SPP OKTOBER 2026 BERHASIL DISINKRONISASI! (${duration} detik)`)
    console.log("ℹ️  Semua kuitansi tervalidasi dan siap dicek di Riwayat Setoran / Cetak Invoice.")
    console.log("======================================================================\n")
  } catch (error) {
    console.error("❌ Terjadi kesalahan saat sinkronisasi SPP:", error)
  } finally {
    await prisma.$disconnect()
    await pool.end()
  }
}

if (require.main === module) {
  runSyncSppOktober2026()
}
