import { PrismaClient, StatusSiswa, StatusPembayaran, Gender } from "@prisma/client"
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
  JANUARI: 1, FEBRUARI: 2, MARET: 3, APRIL: 4,
  MEI: 5, JUNI: 6, JULI: 7, AGUSTUS: 8,
  SEPTEMBER: 9, OKTOBER: 10, NOVEMBER: 11, DESEMBER: 12
}

const MONTH_NAMES_ID = [
  "", "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
]

const SHORT_MONTH_MAP: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, jun: 6, juni: 6,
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

export function cleanNis(raw: string): string {
  if (!raw) return ""
  return raw.replace(/^(NIS|NIM)\s*:\s*/i, "").trim()
}

export function cleanWhatsApp(raw: string): string {
  if (!raw) return ""
  return raw.replace(/[^0-9]/g, "").trim()
}

function normalizeKelompokName(raw: string): string {
  if (!raw) return "KP 88"
  return raw.trim().replace(/\s+/g, " ")
}

function extractKelompokPrefix(raw: string): string {
  const norm = normalizeKelompokName(raw)
  return norm.replace(/\s+/g, "").toUpperCase()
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

export async function seedLanjutanOktober2026() {
  console.log("==========================================================")
  console.log("🌱 MEMULAI SEEDING DATA SISWA: KELAS LANJUTAN (OKTOBER 2026)")
  console.log("==========================================================")

  const filePath = path.resolve(__dirname, "../lanjutan/KP 88-HQ 96 (OKTOBER 2026).csv")
  if (!fs.existsSync(filePath)) {
    throw new Error(`❌ File CSV tidak ditemukan: ${filePath}`)
  }

  // 1. Dapatkan Periode Oktober 2026
  let periode = await prisma.periodePendaftaran.findFirst({
    where: {
      OR: [
        { nama: { contains: "Oktober 2026", mode: "insensitive" } },
        { nama: { contains: "Angkatan 58", mode: "insensitive" } },
        { bulanMulaiSpp: new Date(Date.UTC(2026, 9, 1)) }
      ]
    }
  })

  if (!periode) {
    console.log("⚠️ Periode 'Angkatan 58 (Oktober 2026)' belum ada, membuat periode baru...")
    periode = await prisma.periodePendaftaran.create({
      data: {
        nama: "Angkatan 58 (Oktober 2026)",
        bulanMulaiSpp: new Date(Date.UTC(2026, 9, 1)),
        tanggalMulai: new Date(Date.UTC(2026, 9, 1)),
        tanggalSelesai: new Date(Date.UTC(2027, 3, 30)),
        aktif: true
      }
    })
  }

  console.log(`📋 Menggunakan Periode: "${periode.nama}" (ID: ${periode.id})`)

  // 2. Dapatkan Target Kelas "Kelas Lanjutan"
  let targetKelas = await prisma.kelas.findFirst({
    where: { OR: [{ slug: "kelas-lanjutan" }, { nama: "Kelas Lanjutan" }] }
  })

  if (!targetKelas) {
    targetKelas = await prisma.kelas.create({
      data: {
        nama: "Kelas Lanjutan",
        slug: "kelas-lanjutan",
        biaya: 150000,
        kapasitas: 3000,
        deskripsi: "Kelas tingkat lanjutan untuk santri yang telah lulus kelas Tahsin Dasar / Tahsin Tahfidz.",
        periodeId: periode.id
      }
    })
    console.log(`🏫 Kelas Dibuat: ${targetKelas.nama}`)
  } else {
    console.log(`🏫 Target Kelas: ${targetKelas.nama} (ID: ${targetKelas.id})`)
  }

  // 3. Baca dan Kumpulkan Seluruh NIS dari CSV untuk Pembersihan Idempotent
  const content = fs.readFileSync(filePath, "utf-8")
  const lines = content.split(/\r?\n/)

  const existingNisSeen = new Set<string>()
  const targetNisSet = new Set<string>()

  lines.forEach((lineStr, i) => {
    if (!lineStr.trim()) return
    const cols = parseCSVLine(lineStr)
    const c0 = (cols[0] || "").toUpperCase()
    const c1 = (cols[1] || "").toUpperCase()

    if (c1 === "NIS" || (c0 === "NO" && c1 === "NIS")) return
    if (c0.includes("REKAP") || c0.includes("TOTAL") || c0.includes("JUMLAH")) return
    if (cols.slice(4).some(col => col.toUpperCase().includes("TANGGAL") || col.toUpperCase().includes("JUMLAH"))) return

    let rawNis = (cols[1] || "").trim()
    let rawNama = (cols[2] || "").trim()
    let rawKelompok = (cols[3] || "").trim()

    if (!rawNama && !rawNis) return

    let cleaned = cleanNis(rawNis)
    if (!cleaned) {
      const prefix = extractKelompokPrefix(rawKelompok)
      cleaned = `${prefix}-${String(i).padStart(2, "0")}`
    }
    existingNisSeen.add(cleaned)
    targetNisSet.add(cleaned)
  })

  const targetNisList = Array.from(targetNisSet)
  if (targetNisList.length > 0) {
    console.log(`🧹 Membersihkan data sebelumnya untuk ${targetNisList.length} siswa Kelas Lanjutan di batch ini...`)
    await prisma.detailPembayaran.deleteMany({
      where: { pembayaran: { nis: { in: targetNisList } } }
    })
    await prisma.pembayaran.deleteMany({
      where: { nis: { in: targetNisList } }
    })
    await prisma.siswaKelompok.deleteMany({
      where: { siswaNis: { in: targetNisList } }
    })
    await prisma.siswaKelas.deleteMany({
      where: { siswaNis: { in: targetNisList } }
    })
    await prisma.siswa.deleteMany({
      where: { nis: { in: targetNisList } }
    })
    console.log(`✅ Pembersihan data lama selesai.\n`)
  }

  // 4. Parse Header Bulan & Simpan Data Siswa Beserta SPP
  let currentMonthCols: MonthColMap[] = []
  let totalSiswaSeeded = 0
  let totalPembayaranSeeded = 0
  let totalNominalSeeded = 0

  const batchYear = 2026
  const batchMonth = 10 // Oktober

  const processedNisMap = new Map<string, string>()
  const seenNamesMap = new Map<string, string>()

  let colIndices = {
    nis: 1,
    wa: 2,
    nama: 3,
    kelompok: 4,
    monthStart: -1
  }

  for (let i = 0; i < lines.length; i++) {
    const lineStr = lines[i].trim()
    if (!lineStr) continue
    const cols = parseCSVLine(lineStr)
    const c0 = (cols[0] || "").toUpperCase()
    const c1 = (cols[1] || "").toUpperCase()

    // Baris Header Kolom
    if (c0.includes("REKAP") || c0.includes("TOTAL") || c0.includes("JUMLAH") || c1 === "NIS" || (c0 === "NO" && c1 === "NIS") || cols.some(c => c.toUpperCase() === "NIS")) {
      if (c1 === "NIS" || (c0 === "NO" && c1 === "NIS") || cols.some(c => c.toUpperCase() === "NIS")) {
        // Reset and deteksi indeks kolom secara dinamis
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
        let curYear = batchYear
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

    if (cols.slice(4).some(col => col.toUpperCase().includes("TANGGAL") || col.toUpperCase().includes("JUMLAH"))) {
      continue
    }

    const rawNis = (cols[colIndices.nis] || "").trim()
    const rawWa = colIndices.wa !== -1 ? (cols[colIndices.wa] || "").trim() : ""
    const rawNama = (cols[colIndices.nama] || "").trim()
    const rawKelompok = (cols[colIndices.kelompok] || "").trim()

    if (!rawNama && !rawNis) continue

    const cleanWa = cleanWhatsApp(rawWa)
    let finalNis = cleanNis(rawNis)
    if (!finalNis) {
      const prefix = extractKelompokPrefix(rawKelompok)
      finalNis = `${prefix}-${String(i).padStart(2, "0")}`
    }

    // 1. Validasi Duplikasi NIS dalam kelas yang sama
    let uniqueNis = finalNis
    let dupCount = 1
    if (processedNisMap.has(uniqueNis)) {
      const prevName = processedNisMap.get(uniqueNis)
      if (prevName?.toLowerCase() !== rawNama.toLowerCase()) {
        while (processedNisMap.has(uniqueNis)) {
          dupCount++
          uniqueNis = `${finalNis}-${dupCount}`
        }
        console.log(`   ⚠️ [Duplikasi NIS di CSV] NIS "${finalNis}" milik "${rawNama}" sudah digunakan oleh "${prevName}". Diberikan NIS penyesuaian: "${uniqueNis}".`)
      }
    }
    processedNisMap.set(uniqueNis, rawNama)

    // 2. Validasi Kesamaan Nama dalam kelas yang sama
    const normNama = rawNama.toLowerCase().replace(/[^a-z]/g, "")
    if (seenNamesMap.has(normNama)) {
      const prevNis = seenNamesMap.get(normNama)
      console.log(`   ⚠️ [Peringatan Nama Sama] Santri "${rawNama}" (NIS: ${uniqueNis}) memiliki nama yang sama dengan santri lain di kelas ini (NIS: ${prevNis}).`)
    } else {
      seenNamesMap.set(normNama, uniqueNis)
    }

    const kelompokNama = normalizeKelompokName(rawKelompok)
    const kelompokPrefix = extractKelompokPrefix(rawKelompok)

    const startSppDate = new Date(Date.UTC(batchYear, batchMonth - 1, 1))

    // KELOMPOK
    let targetKelompok = await prisma.kelompok.findFirst({
      where: { nama: kelompokNama, kelasId: targetKelas.id, periodeId: periode.id }
    })

    if (!targetKelompok) {
      targetKelompok = await prisma.kelompok.create({
        data: {
          nama: kelompokNama,
          kelasId: targetKelas.id,
          periodeId: periode.id,
          prefixNis: kelompokPrefix,
          kapasitas: 10
        }
      })
      console.log(`   ✨ Kelompok Dibuat: ${targetKelompok.nama} (${periode.nama})`)
    }

    // SISWA
    const student = await prisma.siswa.upsert({
      where: { nis: uniqueNis },
      update: {
        nama: rawNama,
        whatsapp: cleanWa,
        status: StatusSiswa.Aktif,
        tanggalDaftar: startSppDate,
        bulanMulaiSpp: startSppDate,
        periodeId: periode.id
      },
      create: {
        nis: uniqueNis,
        nama: rawNama,
        whatsapp: cleanWa,
        jenisKelamin: Gender.Perempuan,
        ttl: "-",
        alamat: "-",
        status: StatusSiswa.Aktif,
        tanggalDaftar: startSppDate,
        bulanMulaiSpp: startSppDate,
        periodeId: periode.id
      }
    })

    // RELASI SiswaKelas & SiswaKelompok
    await prisma.siswaKelas.upsert({
      where: { siswaNis_kelasId: { siswaNis: student.nis, kelasId: targetKelas.id } },
      update: {},
      create: { siswaNis: student.nis, kelasId: targetKelas.id }
    })

    await prisma.siswaKelompok.upsert({
      where: { siswaNis_kelompokId: { siswaNis: student.nis, kelompokId: targetKelompok.id } },
      update: {},
      create: { siswaNis: student.nis, kelompokId: targetKelompok.id }
    })

    totalSiswaSeeded++

    // TRANSAKSI SPP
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
      const paymentId = `TRX-LANJUTAN-2026-${student.nis}-${mCol.year}-${String(mCol.monthNum).padStart(2, "0")}`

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
          catatan: `Seeded dari batch baru Kelas Lanjutan Oktober 2026`,
          status: StatusPembayaran.Tervalidasi,
          validatedBy: "admin@tahsin.com",
          validatedAt: txDate
        }
      })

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

      totalPembayaranSeeded++
      totalNominalSeeded += nominal
    }

    console.log(`   👤 [${totalSiswaSeeded}] Santri: ${student.nis} - ${student.nama} (WA: ${student.whatsapp || "-"}) [${targetKelompok.nama}]`)
  }

  console.log("\n==========================================================")
  console.log(`🎉 SEED KELAS LANJUTAN OKTOBER 2026 SELESAI!`)
  console.log(`   Total Siswa: ${totalSiswaSeeded}`)
  console.log(`   Total Pembayaran SPP: ${totalPembayaranSeeded}`)
  console.log(`   Total Nominal: Rp ${totalNominalSeeded.toLocaleString("id-ID")}`)
  console.log("==========================================================")
}

if (require.main === module) {
  seedLanjutanOktober2026()
    .catch((err) => {
      console.error("❌ Error saat seeding:", err)
      process.exit(1)
    })
    .finally(async () => {
      await prisma.$disconnect()
      await pool.end()
    })
}
