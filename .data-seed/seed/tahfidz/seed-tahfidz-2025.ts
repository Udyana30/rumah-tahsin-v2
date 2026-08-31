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

// Map Nama Bulan Indonesia ke Angka (1-12)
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

function cleanNis(raw: string): string {
  if (!raw) return ""
  return raw.replace(/^(NIS|NIM)\s*:\s*/i, "").trim()
}

function cleanWhatsApp(raw: string): string {
  if (!raw) return ""
  return raw.replace(/[^\d+]/g, "").trim()
}

function extractKelompokPrefix(raw: string): string {
  if (!raw) return "TF"
  const clean = raw.trim().replace(/\s+/g, "").toUpperCase()
  return clean || "TF"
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

const FILES_2025 = [
  { fileName: "31-33 (JANUARI 25).csv", batchMonth: 1, batchYear: 2025, expectedPeriodeName: "Angkatan 44 (Agustus 2025)" },
  { fileName: "34-35 (FEBRUARI 25).csv", batchMonth: 2, batchYear: 2025, expectedPeriodeName: "Angkatan 45 (Februari 2025)" },
  { fileName: "36-38 (MARET 25).csv", batchMonth: 3, batchYear: 2025, expectedPeriodeName: "Angkatan 45 (Februari 2025)" },
  { fileName: "39-41 (MEI 25).csv", batchMonth: 5, batchYear: 2025, expectedPeriodeName: "Angkatan 46 (Mei 2025)" },
  { fileName: "42-43 (JUNI 25).csv", batchMonth: 6, batchYear: 2025, expectedPeriodeName: "Angkatan 47 (Juni 2025)" },
  { fileName: "44 (JULI 25).csv", batchMonth: 7, batchYear: 2025, expectedPeriodeName: "Angkatan 47 (Juni 2025)" },
  { fileName: "45-47 (AGUSTUS 25).csv", batchMonth: 8, batchYear: 2025, expectedPeriodeName: "Angkatan 48 (Agustus 2025)" },
  { fileName: "48-50 (SEPTEMBER 25).csv", batchMonth: 9, batchYear: 2025, expectedPeriodeName: "Angkatan 48 (Agustus 2025)" },
  { fileName: "51-52 (OKTOBER 25).csv", batchMonth: 10, batchYear: 2025, expectedPeriodeName: "Angkatan 49 (Oktober 2025)" },
  { fileName: "53 (NOVEMBER 25).csv", batchMonth: 11, batchYear: 2025, expectedPeriodeName: "Angkatan 49 (Oktober 2025)" },
  { fileName: "54-56 (DESEMBER 25).csv", batchMonth: 12, batchYear: 2025, expectedPeriodeName: "Angkatan 50 (Desember 2025)" }
]

async function seedTahfidz2025() {
  console.log("==========================================================")
  console.log("🌱 MEMULAI SEEDING DATA FINANSIAL TAHSIN TAHFIDZ TAHUN 2025")
  console.log("==========================================================")

  const baseDir = path.resolve(process.cwd(), ".data-seed/data/tahfidz/2025")

  // 1. Ambil Seluruh Periode Pendaftaran dari Database
  const allPeriodes = await prisma.periodePendaftaran.findMany({
    orderBy: { bulanMulaiSpp: "asc" }
  })

  if (allPeriodes.length === 0) {
    throw new Error("❌ Tidak ditemukan PeriodePendaftaran di database! Jalankan seed master periode terlebih dahulu.")
  }

  console.log(`📋 Membaca ${allPeriodes.length} periode pendaftaran dari database...`)

  function findBatchPeriode(batchMonth: number, batchYear: number, expectedName: string): string {
    const byMonthYear = allPeriodes.find(p => {
      if (!p.bulanMulaiSpp) return false
      return p.bulanMulaiSpp.getUTCFullYear() === batchYear && (p.bulanMulaiSpp.getUTCMonth() + 1) === batchMonth
    })
    if (byMonthYear) return byMonthYear.id

    const byName = allPeriodes.find(p => p.nama === expectedName)
    if (byName) return byName.id

    return allPeriodes[0].id
  }

  // 2. Target Kelas "Tahsin Tahfidz"
  let targetKelas = await prisma.kelas.findFirst({
    where: { OR: [{ slug: "tahsin-tahfidz" }, { slug: "kelas-tahfidz" }, { nama: "Tahsin Tahfidz" }, { nama: "Kelas Tahfidz" }] }
  })

  if (!targetKelas) {
    targetKelas = await prisma.kelas.create({
      data: {
        nama: "Tahsin Tahfidz",
        slug: "tahsin-tahfidz",
        biaya: 150000,
        kapasitas: 3000,
        deskripsi: "Kelas program hafalan Al-Qur'an / Tahfidz.",
        periodeId: allPeriodes[0].id
      }
    })
    console.log(`🏫 Kelas Dibuat: ${targetKelas.nama}`)
  } else {
    console.log(`🏫 Menggunakan Target Kelas: ${targetKelas.nama} (ID: ${targetKelas.id})`)
  }

  // 3. Kumpulkan NIS & data dari seluruh CSV 2025 Tahfidz
  const existingNisSeen = new Set<string>()
  const targetNisSet = new Set<string>()

  FILES_2025.forEach(({ fileName }) => {
    const filePath = path.join(baseDir, fileName)
    if (!fs.existsSync(filePath)) return
    const content = fs.readFileSync(filePath, "utf-8")
    const lines = content.split(/\r?\n/)

    let hasWa = false

    lines.forEach((lineStr, i) => {
      if (!lineStr.trim()) return
      const cols = parseCSVLine(lineStr)
      const c0 = (cols[0] || "").toUpperCase()
      const c1 = (cols[1] || "").toUpperCase()

      if (c1 === "NIS" || (c0 === "NO" && c1 === "NIS")) {
        if (cols[2] && cols[2].toUpperCase().includes("WA")) hasWa = true
        return
      }
      if (c0.includes("REKAP") || c0.includes("TOTAL") || c0.includes("JUMLAH")) return
      if (cols.slice(4).some(col => col.toUpperCase().includes("TANGGAL") || col.toUpperCase().includes("JUMLAH"))) return

      let rawNis = (cols[1] || "").trim()
      let rawNama = hasWa ? (cols[3] || "").trim() : (cols[2] || "").trim()
      let rawKelompok = hasWa ? (cols[4] || "").trim() : (cols[3] || "").trim()

      if (!rawNama && !rawNis) return

      let cleaned = cleanNis(rawNis)
      if (!cleaned) {
        const prefix = extractKelompokPrefix(rawKelompok)
        cleaned = `${prefix}-${String(i).padStart(2, "0")}`
      } else if (existingNisSeen.has(cleaned)) {
        cleaned = `SAMA-NIS-${cleaned}`
      }
      existingNisSeen.add(cleaned)
      targetNisSet.add(cleaned)
    })
  })

  // 4. Hapus Data 2025 Tahfidz Lama (Idempotent execution)
  const targetNisList = Array.from(targetNisSet)
  if (targetNisList.length > 0) {
    console.log(`🧹 Menghapus data ${targetNisList.length} siswa angkatan 2025 Kelas Tahfidz lama beserta riwayat pembayarannya...`)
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
    console.log(`✅ Pembersihan data lama 2025 Kelas Tahfidz selesai.\n`)
  }

  let totalSiswaSeeded = 0
  let totalPembayaranSeeded = 0
  let totalNominalSeeded = 0

  const globalNisSeen = new Set<string>()

  // 5. Seed File per File
  for (const fileConfig of FILES_2025) {
    const { fileName, batchMonth, batchYear, expectedPeriodeName } = fileConfig
    const filePath = path.join(baseDir, fileName)
    if (!fs.existsSync(filePath)) continue

    const mainPeriodeId = findBatchPeriode(batchMonth, batchYear, expectedPeriodeName)
    const mainPeriode = allPeriodes.find(p => p.id === mainPeriodeId)
    console.log(`\n📁 Memproses File: ${fileName} ➔ Periode Utama Batch: "${mainPeriode?.nama || mainPeriodeId}"`)

    const content = fs.readFileSync(filePath, "utf-8")
    const lines = content.split(/\r?\n/)
    let currentMonthCols: MonthColMap[] = []
    let hasWaCol = false

    for (let i = 0; i < lines.length; i++) {
      const lineStr = lines[i].trim()
      if (!lineStr) continue
      const cols = parseCSVLine(lineStr)
      const c0 = (cols[0] || "").toUpperCase()
      const c1 = (cols[1] || "").toUpperCase()

      // Header Row
      if (c0.includes("REKAP") || c0.includes("TOTAL") || c0.includes("JUMLAH") || c1 === "NIS" || (c0 === "NO" && c1 === "NIS")) {
        if (c1 === "NIS" || (c0 === "NO" && c1 === "NIS")) {
          let monthStartIdx = 4
          if (cols[2] && cols[2].toUpperCase().includes("WA")) {
            hasWaCol = true
            monthStartIdx = 5
          } else {
            hasWaCol = false
            monthStartIdx = 4
          }

          const monthCols: MonthColMap[] = []
          let curYear = batchYear
          let prevMonthNum = 0

          for (let cIdx = monthStartIdx; cIdx < cols.length; cIdx += 2) {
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
          if (monthCols.length > 0) currentMonthCols = monthCols
        }
        continue
      }

      if (cols.slice(4).some(col => col.toUpperCase().includes("TANGGAL") || col.toUpperCase().includes("JUMLAH"))) {
        continue
      }

      let rawNis = (cols[1] || "").trim()
      let rawWa = ""
      let rawNama = ""
      let rawKelompok = ""

      if (hasWaCol) {
        rawWa = (cols[2] || "").trim()
        rawNama = (cols[3] || "").trim()
        rawKelompok = (cols[4] || "").trim()
      } else {
        rawNama = (cols[2] || "").trim()
        rawKelompok = (cols[3] || "").trim()
      }

      if (!rawNama && !rawNis) continue

      let finalNis = cleanNis(rawNis)
      if (!finalNis) {
        const prefix = extractKelompokPrefix(rawKelompok)
        finalNis = `${prefix}-${String(i).padStart(2, "0")}`
      } else if (globalNisSeen.has(finalNis)) {
        finalNis = `SAMA-NIS-${finalNis}`
      }
      globalNisSeen.add(finalNis)

      const cleanWa = cleanWhatsApp(rawWa)
      const kelompokNamaAsli = rawKelompok.trim() || "Kelompok Tahfidz"

      // Cari bulan pertama pembayaran SPP santri (untuk bulanMulaiSpp & tanggalDaftar)
      let startSppDate = new Date(Date.UTC(batchYear, batchMonth - 1, 1))
      for (const mCol of currentMonthCols) {
        const dateStr = cols[mCol.colIdx]?.trim()
        const amountStr = cols[mCol.colIdx + 1]?.trim()
        if (dateStr && !dateStr.toUpperCase().includes("BELUM") && !dateStr.toUpperCase().includes("CUTI") && dateStr !== "-") {
          const amt = parseInt(amountStr.replace(/[^0-9]/g, ""), 10)
          if (!isNaN(amt) && amt > 0) {
            startSppDate = new Date(Date.UTC(mCol.year, mCol.monthNum - 1, 1))
            break
          }
        }
      }

      // KELOMPOK: Preservasi nama asli CSV, pencarian idempotent
      let targetKelompok = await prisma.kelompok.findFirst({
        where: { nama: kelompokNamaAsli, kelasId: targetKelas.id, periodeId: mainPeriodeId }
      })

      if (!targetKelompok) {
        targetKelompok = await prisma.kelompok.create({
          data: {
            nama: kelompokNamaAsli,
            kelasId: targetKelas.id,
            periodeId: mainPeriodeId,
            prefixNis: extractKelompokPrefix(rawKelompok),
            kapasitas: 10
          }
        })
        console.log(`   ✨ Kelompok Dibuat: ${targetKelompok.nama} (Periode: ${mainPeriode?.nama})`)
      }

      // SISWA: Terikat ke mainPeriodeId
      const student = await prisma.siswa.upsert({
        where: { nis: finalNis },
        update: {
          nama: rawNama,
          whatsapp: cleanWa,
          status: StatusSiswa.Aktif,
          tanggalDaftar: startSppDate,
          bulanMulaiSpp: startSppDate,
          periodeId: mainPeriodeId
        },
        create: {
          nis: finalNis,
          nama: rawNama,
          jenisKelamin: Gender.Perempuan,
          ttl: "-",
          alamat: "-",
          whatsapp: cleanWa,
          status: StatusSiswa.Aktif,
          tanggalDaftar: startSppDate,
          bulanMulaiSpp: startSppDate,
          periodeId: mainPeriodeId
        }
      })

      // SiswaKelas & SiswaKelompok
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

      // Transaksi SPP
      for (const mCol of currentMonthCols) {
        const dateStr = cols[mCol.colIdx]?.trim()
        const amountStr = cols[mCol.colIdx + 1]?.trim()
        if (!dateStr || dateStr.toUpperCase().includes("BELUM") || dateStr.toUpperCase().includes("CUTI") || dateStr === "-") {
          continue
        }
        const nominal = parseInt(amountStr.replace(/[^0-9]/g, ""), 10)
        if (isNaN(nominal) || nominal <= 0) continue

        const txDate = parseTransactionDate(dateStr, mCol.monthNum, mCol.year)
        const paymentId = `TRX-TAHFIDZ-2025-${student.nis}-${mCol.year}-${String(mCol.monthNum).padStart(2, "0")}`

        const payment = await prisma.pembayaran.create({
          data: {
            id: paymentId,
            nis: student.nis,
            total: nominal,
            tanggal: txDate,
            keterangan: `Pembayaran SPP ${mCol.monthName} ${mCol.year}`,
            pengirim: student.nama,
            catatan: `Seeded dari Tahsin Tahfidz batch 2025 (${fileName})`,
            status: StatusPembayaran.Tervalidasi,
            validatedBy: "admin@tahsin.com",
            validatedAt: txDate
          }
        })

        await prisma.detailPembayaran.create({
          data: {
            pembayaranId: payment.id,
            item: `SPP ${mCol.monthName}`,
            bulan: mCol.monthName,
            tahun: mCol.year,
            nominal
          }
        })

        totalPembayaranSeeded++
        totalNominalSeeded += nominal
      }

      console.log(`   👤 [${totalSiswaSeeded}] Santri: ${student.nis} - ${student.nama} (WA: ${student.whatsapp || "-"}) ➔ SPP Mulai: ${startSppDate.toISOString().slice(0, 7)} (${targetKelompok.nama} | ${mainPeriode?.nama})`)
    }
  }

  console.log("\n==========================================================")
  console.log("🎉 SEEDING DATA KELAS TAHSIN TAHFIDZ 2025 BERHASIL SELESAI SUKSES!")
  console.log("==========================================================")
  console.log(`📊 Ringkasan Data Ter-seed:`)
  console.log(`   ├─ Total Berkas CSV     : ${FILES_2025.length} File`)
  console.log(`   ├─ Total Siswa          : ${totalSiswaSeeded} Santri`)
  console.log(`   ├─ Total Transaksi SPP  : ${totalPembayaranSeeded} Detail Bulan Pembayaran`)
  console.log(`   └─ Total Nominal SPP    : Rp ${totalNominalSeeded.toLocaleString("id-ID")}`)
  console.log("==========================================================")
}

seedTahfidz2025()
  .catch((e) => {
    console.error("❌ Gagal menjalankan seedTahfidz2025:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
