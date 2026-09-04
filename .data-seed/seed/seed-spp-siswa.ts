import fs from "fs"
import path from "path"
import readline from "readline"
import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import dotenv from "dotenv"

dotenv.config()

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error("DATABASE_URL tidak ditemukan di .env")
}

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

// Pemeta Bulan Standar
const MONTH_MAP: Record<string, number> = {
  JANUARI: 1, JAN: 1,
  FEBRUARI: 2, FEB: 2, FEBR: 2,
  MARET: 3, MAR: 3,
  APRIL: 4, APR: 4,
  MEI: 5,
  JUNI: 6, JUN: 6,
  JULI: 7, JUL: 7,
  AGUSTUS: 8, AGU: 8, AGUST: 8, AGS: 8,
  SEPTEMBER: 9, SEP: 9, SEPT: 9,
  OKTOBER: 10, OKT: 10,
  NOVEMBER: 11, NOV: 11,
  DESEMBER: 12, DES: 12,
}

function parseTanggalBayar(val: string, monthIndex: number, yearIndex: number): Date | null {
  if (!val) return null
  const cleaned = val.trim().toLowerCase()
  if (!cleaned || cleaned.includes("belum") || cleaned.includes("libur") || cleaned.includes("cuti") || cleaned.includes("bebas")) {
    return null
  }
  const dayMatch = cleaned.match(/(\d{1,2})/)
  const day = dayMatch ? parseInt(dayMatch[1], 10) : 10
  const validDay = Math.min(Math.max(day, 1), 28)
  return new Date(Date.UTC(yearIndex, monthIndex - 1, validDay))
}

function parseNominal(val: string): number {
  if (!val) return 0
  const cleaned = val.replace(/[^0-9]/g, "")
  return cleaned ? parseInt(cleaned, 10) : 0
}

function parseCsvRecords(csvContent: string): string[][] {
  const records: string[][] = []
  let currentField = ""
  let currentRecord: string[] = []
  let inQuotes = false

  for (let i = 0; i < csvContent.length; i++) {
    const char = csvContent[i]
    const nextChar = csvContent[i + 1]

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      currentRecord.push(currentField.trim())
      currentField = ""
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++
      }
      currentRecord.push(currentField.trim())
      if (currentRecord.some(f => f.length > 0)) {
        records.push(currentRecord)
      }
      currentRecord = []
      currentField = ""
    } else {
      currentField += char
    }
  }

  if (currentField || currentRecord.length > 0) {
    currentRecord.push(currentField.trim())
    if (currentRecord.some(f => f.length > 0)) {
      records.push(currentRecord)
    }
  }

  return records
}

function parseArguments(): { filePath?: string; nama?: string } {
  const args = process.argv.slice(2)
  let filePath: string | undefined
  let nama: string | undefined

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--file" && args[i + 1]) {
      filePath = args[i + 1]
      i++
    } else if (args[i] === "--nama" && args[i + 1]) {
      nama = args[i + 1]
      i++
    }
  }
  return { filePath, nama }
}

function askQuestion(rl: readline.Interface, query: string): Promise<string> {
  return new Promise(resolve => rl.question(query, resolve))
}

async function selectCsvFileInteractively(rl: readline.Interface): Promise<string> {
  const baseDataDir = path.resolve(process.cwd(), ".data-seed/data")
  const categories = ["tahsin-dasar", "lanjutan", "tahfidz"]

  console.log("\n📂 Pilih Kategori Kelas:")
  categories.forEach((cat, idx) => console.log(`   [${idx + 1}] ${cat}`))
  const catChoiceStr = await askQuestion(rl, "👉 Masukkan nomor pilihan kategori (1-3): ")
  const catIdx = parseInt(catChoiceStr.trim(), 10) - 1
  const selectedCat = categories[catIdx] || "tahsin-dasar"

  const catDir = path.join(baseDataDir, selectedCat)
  const years = fs.existsSync(catDir) ? fs.readdirSync(catDir).filter(y => fs.statSync(path.join(catDir, y)).isDirectory()) : []
  
  console.log(`\n📅 Pilih Tahun Ajaran untuk ${selectedCat}:`)
  years.forEach((yr, idx) => console.log(`   [${idx + 1}] Tahun ${yr}`))
  const yrChoiceStr = await askQuestion(rl, `👉 Masukkan nomor pilihan tahun (1-${years.length}): `)
  const yrIdx = parseInt(yrChoiceStr.trim(), 10) - 1
  const selectedYr = years[yrIdx] || "2025"

  const yearDir = path.join(catDir, selectedYr)
  const csvFiles = fs.existsSync(yearDir) ? fs.readdirSync(yearDir).filter(f => f.endsWith(".csv")) : []

  console.log(`\n📄 Pilih Berkas CSV di folder ${selectedCat}/${selectedYr}:`)
  csvFiles.forEach((file, idx) => console.log(`   [${idx + 1}] ${file}`))
  const fileChoiceStr = await askQuestion(rl, `👉 Masukkan nomor berkas (1-${csvFiles.length}): `)
  const fileIdx = parseInt(fileChoiceStr.trim(), 10) - 1
  const selectedFile = csvFiles[fileIdx]

  if (!selectedFile) {
    throw new Error("❌ Berkas CSV tidak valid!")
  }

  return path.join(yearDir, selectedFile)
}

async function seedSppSiswa() {
  console.log("==========================================================")
  console.log("💳 SEEDER PRESISI SPP SISWA TUNGGAL (SAFE SPP RE-SEEDER)")
  console.log("==========================================================")

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  })

  try {
    const cliArgs = parseArguments()
    let targetFilePath = cliArgs.filePath
    let targetNama = cliArgs.nama

    // 1. Tentukan Berkas CSV Target
    if (targetFilePath) {
      targetFilePath = path.resolve(process.cwd(), targetFilePath)
      if (!fs.existsSync(targetFilePath)) {
        throw new Error(`❌ File CSV tidak ditemukan di: ${targetFilePath}`)
      }
      console.log(`📌 Berkas CSV ditentukan via argument: ${path.basename(targetFilePath)}`)
    } else {
      targetFilePath = await selectCsvFileInteractively(rl)
      console.log(`📌 Berkas CSV terpilih: ${path.basename(targetFilePath)}`)
    }

    // Baca CSV
    const csvContent = fs.readFileSync(targetFilePath, "utf8")
    const records = parseCsvRecords(csvContent)

    // 2. Tentukan Nama / NIS Siswa Target
    if (!targetNama) {
      targetNama = await askQuestion(rl, "\n👤 Masukkan Nama / NIS Siswa yang ingin di-seed SPP: ")
    }
    targetNama = targetNama.trim()
    if (!targetNama) {
      throw new Error("❌ Nama atau NIS Siswa tidak boleh kosong!")
    }

    // 3. Deteksi Header & Kolom Bulan SPP
    let headerLineIdx = -1
    for (let i = 0; i < records.length; i++) {
      const rowUpper = records[i].map(c => c.toUpperCase())
      if (rowUpper.some(c => c.includes("NIS")) && rowUpper.some(c => c.includes("NAMA"))) {
        headerLineIdx = i
        break
      }
    }

    if (headerLineIdx === -1) {
      throw new Error("❌ Format header CSV tidak valid (tidak ditemukan kolom NIS dan NAMA).")
    }

    const headerCols = records[headerLineIdx].map(c => c.trim().toUpperCase())
    const nisColIdx = headerCols.findIndex(c => c === "NIS")
    const namaColIdx = headerCols.findIndex(c => c === "NAMA")
    const kelompokColIdx = headerCols.findIndex(c => c.includes("KELOMPOK"))
    const waColIdx = headerCols.findIndex(c => c.includes("WA") || c.includes("WHATSAPP") || c.includes("HP"))

    // Hitung Tahun & Bulan Batch dari CSV
    let batchYear = 2025
    const yearMatch = targetFilePath.match(/202[4-6]/)
    if (yearMatch) batchYear = parseInt(yearMatch[0], 10)

    let batchMonth = 1
    const filenameUpper = path.basename(targetFilePath).toUpperCase()
    for (const [mName, mNum] of Object.entries(MONTH_MAP)) {
      if (filenameUpper.includes(mName)) {
        batchMonth = mNum
        break
      }
    }

    const monthColumns: { name: string; monthNum: number; yearNum: number; tglIdx: number; jmlIdx: number }[] = []
    let currentYearTracking = batchYear
    let prevMonthNum = -1

    for (let colIdx = 0; colIdx < headerCols.length; colIdx++) {
      const colName = headerCols[colIdx]
      if (MONTH_MAP[colName]) {
        const monthNum = MONTH_MAP[colName]
        if (prevMonthNum !== -1 && monthNum < prevMonthNum) {
          currentYearTracking++
        }
        prevMonthNum = monthNum
        monthColumns.push({
          name: colName,
          monthNum,
          yearNum: currentYearTracking,
          tglIdx: colIdx,
          jmlIdx: colIdx + 1
        })
      }
    }

    // 4. Cari Baris Siswa di CSV
    let matchedRow: string[] | null = null
    for (let i = headerLineIdx + 1; i < records.length; i++) {
      const cols = records[i]
      const nisVal = (cols[nisColIdx] || "").trim()
      const namaVal = (cols[namaColIdx] || "").replace(/[\r\n]+/g, " ").trim()

      if (!namaVal && !nisVal) continue

      if (
        namaVal.toLowerCase().includes(targetNama.toLowerCase()) ||
        nisVal.toLowerCase() === targetNama.toLowerCase()
      ) {
        matchedRow = cols
        break
      }
    }

    if (!matchedRow) {
      throw new Error(`❌ Siswa '${targetNama}' tidak ditemukan di berkas CSV ${path.basename(targetFilePath)}!`)
    }

    const rawNis = (matchedRow[nisColIdx] || "").trim()
    const rawNama = (matchedRow[namaColIdx] || "").replace(/[\r\n]+/g, " ").trim()
    const rawKelompok = (matchedRow[kelompokColIdx] || "").trim()
    const rawWa = waColIdx !== -1 ? (matchedRow[waColIdx] || "").trim() : ""

    let cleanNis = rawNis.replace(/^(NIS|NIM)\s*:\s*/i, "").trim()
    if (!cleanNis) {
      cleanNis = `DIBUAT_SINGLE_${Date.now().toString().slice(-6)}`
    }

    console.log("\n==========================================================")
    console.log("🎯 SANTRI DITEMUKAN DARI CSV:")
    console.log(`   ├─ Nama Siswa  : ${rawNama}`)
    console.log(`   ├─ NIS CSV     : ${cleanNis}`)
    console.log(`   ├─ Kelompok    : ${rawKelompok}`)
    console.log(`   └─ File Source : ${path.basename(targetFilePath)}`)
    console.log("==========================================================")

    // 5. Smart DB Lookup: Cari SELURUH NIS milik santri ini di Database (mencegah duplikat NIS lama)
    const existingSiswaList = await prisma.siswa.findMany({
      where: {
        OR: [
          { nis: cleanNis },
          { nama: { contains: rawNama, mode: "insensitive" } }
        ]
      },
      select: { nis: true, nama: true }
    })

    const allMatchedNisSet = new Set<string>()
    allMatchedNisSet.add(cleanNis)
    existingSiswaList.forEach(s => allMatchedNisSet.add(s.nis))
    const allMatchedNisList = Array.from(allMatchedNisSet)

    console.log(`🔍 Mengisolasi ${allMatchedNisList.length} identitas NIS santri di database: ${allMatchedNisList.join(", ")}`)

    // 6. Pembersihan Pembayaran Lama (ISOLATED CLEANUP)
    const oldPayments = await prisma.pembayaran.findMany({
      where: { nis: { in: allMatchedNisList } },
      select: { id: true }
    })
    const oldPaymentIds = oldPayments.map(p => p.id)

    if (oldPaymentIds.length > 0) {
      const deletedDetails = await prisma.detailPembayaran.deleteMany({
        where: { pembayaranId: { in: oldPaymentIds } }
      })
      const deletedPayments = await prisma.pembayaran.deleteMany({
        where: { id: { in: oldPaymentIds } }
      })
      console.log(`🧹 Membersihkan riwayat lama santri ini: ${deletedPayments.count} Pembayaran & ${deletedDetails.count} Detail Pembayaran terhapus.`)
    } else {
      console.log(`ℹ️ Tidak ditemukan riwayat pembayaran lama untuk santri ini.`)
    }

    // 7. Tentukan Kelas & Periode Target
    let classSlug = "tahsin-dasar"
    if (targetFilePath.includes("lanjutan")) classSlug = "lanjutan"
    if (targetFilePath.includes("tahfidz")) classSlug = "tahfidz"

    const targetKelas = await prisma.kelas.findFirst({
      where: {
        OR: [
          { slug: classSlug },
          { nama: { contains: classSlug, mode: "insensitive" } }
        ]
      }
    })

    if (!targetKelas) {
      throw new Error(`❌ Kelas target (${classSlug}) tidak ditemukan di database!`)
    }

    const allPeriodes = await prisma.periodePendaftaran.findMany({
      orderBy: { bulanMulaiSpp: "asc" }
    })

    const targetPeriodeId = allPeriodes.find(p => {
      if (!p.bulanMulaiSpp) return false
      return p.bulanMulaiSpp.getUTCFullYear() === batchYear && (p.bulanMulaiSpp.getUTCMonth() + 1) === batchMonth
    })?.id || allPeriodes[0].id

    // Kelompok
    const kelompokNama = rawKelompok ? rawKelompok.trim() : `K-${batchYear}`
    let kelompok = await prisma.kelompok.findFirst({
      where: { nama: kelompokNama, kelasId: targetKelas.id }
    })

    if (!kelompok) {
      kelompok = await prisma.kelompok.create({
        data: {
          nama: kelompokNama,
          kelasId: targetKelas.id,
          periodeId: targetPeriodeId,
          prefixNis: kelompokNama,
          kapasitas: 30
        }
      })
    }

    // 8. Upsert Profil Siswa Utamanya
    const startSppDate = new Date(Date.UTC(batchYear, batchMonth - 1, 1))

    const siswa = await prisma.siswa.upsert({
      where: { nis: cleanNis },
      update: {
        nama: rawNama,
        whatsapp: rawWa || undefined,
        status: "Aktif",
        periodeId: targetPeriodeId
      },
      create: {
        nis: cleanNis,
        nama: rawNama,
        whatsapp: rawWa || "",
        jenisKelamin: "Perempuan",
        ttl: "-",
        alamat: "-",
        status: "Aktif",
        tanggalDaftar: startSppDate,
        periodeId: targetPeriodeId
      }
    })

    // Hubungkan Siswa-Kelas & Siswa-Kelompok
    await prisma.siswaKelas.upsert({
      where: { siswaNis_kelasId: { siswaNis: siswa.nis, kelasId: targetKelas.id } },
      update: {},
      create: { siswaNis: siswa.nis, kelasId: targetKelas.id }
    })

    await prisma.siswaKelompok.upsert({
      where: { siswaNis_kelompokId: { siswaNis: siswa.nis, kelompokId: kelompok.id } },
      update: {},
      create: { siswaNis: siswa.nis, kelompokId: kelompok.id }
    })

    // 9. Re-Create Data Pembayaran SPP Baru Presisi Dari CSV
    const monthNamesIndo = ["", "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]

    let paymentCount = 0
    let totalNominal = 0

    for (const mCol of monthColumns) {
      const tglVal = matchedRow[mCol.tglIdx] || ""
      const jmlVal = matchedRow[mCol.jmlIdx] || ""

      const nominal = parseNominal(jmlVal)
      if (nominal > 0) {
        const tglBayar = parseTanggalBayar(tglVal, mCol.monthNum, mCol.yearNum) || new Date(Date.UTC(mCol.yearNum, mCol.monthNum - 1, 10))
        const bulanName = monthNamesIndo[mCol.monthNum]

        const paymentId = `PAY-SPP-${siswa.nis}-${mCol.yearNum}-${mCol.monthNum.toString().padStart(2, "0")}`

        await prisma.pembayaran.create({
          data: {
            id: paymentId,
            nis: siswa.nis,
            total: nominal,
            tanggal: tglBayar,
            status: "Tervalidasi",
            validatedBy: "seeder-spp@tahsin.com",
            validatedAt: tglBayar,
            catatan: `Seed SPP ${bulanName} ${mCol.yearNum}`,
            detailPembayaran: {
              create: {
                item: "SPP Bulanan",
                bulan: bulanName,
                tahun: mCol.yearNum,
                nominal: nominal
              }
            }
          }
        })

        paymentCount++
        totalNominal += nominal
      }
    }

    console.log("\n==========================================================")
    console.log(`🎉 SEED SPP SISWA TUNGGAL BERHASIL: ${siswa.nama} (${siswa.nis})`)
    console.log("==========================================================")
    console.log(`📊 Rekapitulasi Data Pembayaran SPP Ter-seed:`)
    console.log(`   ├─ Nama Santri       : ${siswa.nama}`)
    console.log(`   ├─ NIS               : ${siswa.nis}`)
    console.log(`   ├─ Kelompok          : ${kelompok.nama}`)
    console.log(`   ├─ Total Bulan Bayar : ${paymentCount} Bulan`)
    console.log(`   └─ Total Nominal SPP : Rp ${totalNominal.toLocaleString("id-ID")}`)
    console.log("==========================================================")
    console.log("✅ DATA SANTRI LAIN DI DATABASE TETAP UTUH & AMAN TERJAGA.")

  } catch (error: any) {
    console.error("\n❌ GAGAL SEED SPP SISWA TUNGGAL:", error.message || error)
  } finally {
    rl.close()
    await prisma.$disconnect()
  }
}

seedSppSiswa()
