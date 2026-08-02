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

// Map Singkatan Bulan dalam Tanggal Pembayaran ke Angka (1-12)
const SHORT_MONTH_MAP: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, jun: 6, juni: 6,
  jul: 7, juli: 7, ags: 8, agu: 8, sep: 9, okt: 10, nov: 11, des: 12
}

interface MonthColumnInfo {
  colIdx: number
  monthName: string
  monthNum: number
  year: number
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

async function seedAgustus2024() {
  console.log("==========================================================")
  console.log("🌱 MEMULAI SEEDING DATA: 20-21 (AGUSTUS 24).csv")
  console.log("==========================================================")

  const csvFilePath = path.resolve(process.cwd(), ".data-seed/tahfidz/2024/20-21 (AGUSTUS 24).csv")

  if (!fs.existsSync(csvFilePath)) {
    throw new Error(`File CSV tidak ditemukan pada lokasi: ${csvFilePath}`)
  }

  const csvContent = fs.readFileSync(csvFilePath, "utf8")
  const lines = csvContent.split(/\r?\n/).filter((l) => l.trim().length > 0)

  if (lines.length < 6) {
    throw new Error("Format CSV tidak valid atau kurang dari 6 baris header.")
  }

  // 1. Ekstrak NIS siswa dari CSV untuk pembersihan khusus
  const targetNisList: string[] = []
  for (let i = 6; i < lines.length; i++) {
    const cols = lines[i].split(",")
    const nis = cols[1]?.trim()
    if (nis && !targetNisList.includes(nis)) {
      targetNisList.push(nis)
    }
  }

  if (targetNisList.length > 0) {
    console.log(`🧹 Menghapus data ${targetNisList.length} siswa angkatan Agustus 2024 beserta riwayat pembayarnnya...`)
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
    console.log(`✅ Data ${targetNisList.length} siswa lama berhasil dibersihkan.\n`)
  }

  // 2. Parsing Header Kolom Bulan & Tahun
  const headerMonthsLine = lines[4]
  const rawMonthCols = headerMonthsLine.split(",")

  const monthColumns: MonthColumnInfo[] = []
  let currentYear = 2024
  let prevMonthNum = 0

  for (let colIdx = 4; colIdx < rawMonthCols.length; colIdx += 2) {
    const rawMonthName = rawMonthCols[colIdx]?.trim().toUpperCase()
    if (!rawMonthName || !MONTH_MAP[rawMonthName]) continue

    const monthNum = MONTH_MAP[rawMonthName]

    if (prevMonthNum > 0 && monthNum < prevMonthNum) {
      currentYear++
    }
    prevMonthNum = monthNum

    monthColumns.push({
      colIdx,
      monthName: MONTH_NAMES_ID[monthNum],
      monthNum,
      year: currentYear
    })
  }

  console.log(`📌 Berhasil memetakan ${monthColumns.length} kolom SPP bulan/tahun:`)
  console.log(`   Rentang: ${monthColumns[0].monthName} ${monthColumns[0].year} s/d ${monthColumns[monthColumns.length - 1].monthName} ${monthColumns[monthColumns.length - 1].year}\n`)

  // 3. Buat / Dapatkan Periode "Agustus 2024" (Standard Naming Format: Title Case)
  const namaPeriode = "Agustus 2024"
  let periode = await prisma.periodePendaftaran.findFirst({
    where: { nama: namaPeriode }
  })

  if (!periode) {
    periode = await prisma.periodePendaftaran.create({
      data: {
        nama: namaPeriode,
        tanggalMulai: new Date("2024-08-01"),
        bulanMulaiSpp: new Date("2024-08-01"),
        aktif: true
      }
    })
    console.log(`📌 Periode Pendaftaran Baru Berhasil Dibuat: "${periode.nama}"`)
  } else {
    console.log(`📌 Menggunakan Periode Pendaftaran: "${periode.nama}"`)
  }

  // Hubungkan ke kelas "Tahsin Tahfidz"
  let targetKelas = await prisma.kelas.findFirst({
    where: { OR: [{ slug: "tahsin-tahfidz" }, { nama: "Tahsin Tahfidz" }] }
  })

  if (!targetKelas) {
    targetKelas = await prisma.kelas.create({
      data: {
        nama: "Tahsin Tahfidz",
        slug: "tahsin-tahfidz",
        biaya: 150000,
        kapasitas: 45,
        deskripsi: "Kelas gabungan perbaikan bacaan dan hafalan Al-Qur'an.",
        periodeId: periode.id
      }
    })
  } else {
    // Pastikan kelas terhubung ke periode Angkatan AGUSTUS 2024
    await prisma.kelas.update({
      where: { id: targetKelas.id },
      data: { periodeId: periode.id }
    })
  }

  console.log(`🏫 Menggunakan Target Kelas: ${targetKelas.nama} (ID: ${targetKelas.id})`)

  let totalSiswaSeeded = 0
  let totalPembayaranSeeded = 0

  // 4. Iterasi setiap baris santri pada CSV
  for (let i = 6; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) continue
    const cols = line.split(",")

    const nis = cols[1]?.trim()
    const nama = cols[2]?.trim()
    const rawKelompokNo = cols[3]?.trim()
    const kelompokNama = rawKelompokNo ? `Kelompok ${rawKelompokNo}` : "Kelompok 20"

    if (!nis || !nama) continue

    // Upsert Kelompok Belajar sesuai dengan kelas Tahsin Tahfidz
    let targetKelompok = await prisma.kelompok.findFirst({
      where: { nama: kelompokNama, kelasId: targetKelas.id }
    })

    if (!targetKelompok) {
      targetKelompok = await prisma.kelompok.create({
        data: {
          nama: kelompokNama,
          kelasId: targetKelas.id,
          prefixNis: rawKelompokNo || "20",
          kapasitas: 30
        }
      })
    }

    // 🔍 ANALISIS DINAMIS BULAN MULAI SPP & TANGGAL DAFTAR SISWA:
    // Mencari bulan pertama berbayar (bukan "BELUM MULAI") dari CSV untuk menentukan tanggalDaftar & bulanMulaiSpp secara presisi
    let startSppDate = new Date("2024-08-01") // fallback awal angkatan
    for (const mCol of monthColumns) {
      const dateStr = cols[mCol.colIdx]?.trim()
      const amountStr = cols[mCol.colIdx + 1]?.trim()
      if (dateStr && dateStr.toUpperCase() !== "BELUM MULAI") {
        const amountClean = parseInt(amountStr.replace(/[^0-9]/g, ""), 10)
        if (!isNaN(amountClean) && amountClean > 0) {
          // Terdeteksi bulan pertama santri mulai membayar SPP!
          startSppDate = new Date(Date.UTC(mCol.year, mCol.monthNum - 1, 1))
          break
        }
      }
    }

    // Upsert Profil Siswa
    const student = await prisma.siswa.upsert({
      where: { nis },
      update: {
        nama,
        status: StatusSiswa.Aktif,
        tanggalDaftar: startSppDate,
        bulanMulaiSpp: startSppDate,
        periodeId: periode.id
      },
      create: {
        nis,
        nama,
        jenisKelamin: Gender.Perempuan, // Rekap angkatan ini berisi santriwati
        ttl: "-",
        alamat: "-",
        status: StatusSiswa.Aktif,
        tanggalDaftar: startSppDate,
        bulanMulaiSpp: startSppDate,
        whatsapp: "081200000000",
        periodeId: periode.id
      }
    })

    // Hubungkan Siswa ke Kelas
    await prisma.siswaKelas.upsert({
      where: { siswaNis_kelasId: { siswaNis: student.nis, kelasId: targetKelas.id } },
      update: {},
      create: { siswaNis: student.nis, kelasId: targetKelas.id }
    })

    // Hubungkan Siswa ke Kelompok Belajar (Kelompok 20)
    await prisma.siswaKelompok.upsert({
      where: { siswaNis_kelompokId: { siswaNis: student.nis, kelompokId: targetKelompok.id } },
      update: {},
      create: { siswaNis: student.nis, kelompokId: targetKelompok.id }
    })

    totalSiswaSeeded++
    const formattedStartDate = `${startSppDate.getUTCFullYear()}-${String(startSppDate.getUTCMonth() + 1).padStart(2, "0")}`
    console.log(`👤 [${totalSiswaSeeded}] Siswa: ${student.nis} - ${student.nama} ➔ Mulai SPP: ${formattedStartDate} (${targetKelompok.nama})`)

    // 5. Seeding Riwayat Pembayaran SPP Bulanan
    let studentPaymentCount = 0
    for (const mCol of monthColumns) {
      const dateStr = cols[mCol.colIdx]?.trim()
      const amountStr = cols[mCol.colIdx + 1]?.trim()

      if (!dateStr || dateStr.toUpperCase() === "BELUM MULAI") continue

      const amountClean = parseInt(amountStr.replace(/[^0-9]/g, ""), 10)
      if (isNaN(amountClean) || amountClean <= 0) continue

      const txDate = parseTransactionDate(dateStr, mCol.monthNum, mCol.year)
      const paymentCustomId = `BAYAR-${student.nis}-${mCol.year}-${String(mCol.monthNum).padStart(2, "0")}`

      await prisma.$transaction(async (tx) => {
        const pembayaran = await tx.pembayaran.upsert({
          where: { id: paymentCustomId },
          update: {
            total: amountClean,
            tanggal: txDate,
            status: StatusPembayaran.Tervalidasi,
            validatedBy: "admin@tahsin.com",
            validatedAt: new Date()
          },
          create: {
            id: paymentCustomId,
            nis: student.nis,
            total: amountClean,
            tanggal: txDate,
            status: StatusPembayaran.Tervalidasi,
            catatan: `Import otomatis SPP ${mCol.monthName} ${mCol.year}`,
            validatedBy: "admin@tahsin.com",
            validatedAt: new Date()
          }
        })

        await tx.detailPembayaran.upsert({
          where: {
            pembayaranId_bulan_tahun: {
              pembayaranId: pembayaran.id,
              bulan: mCol.monthName,
              tahun: mCol.year
            }
          },
          update: { nominal: amountClean },
          create: {
            pembayaranId: pembayaran.id,
            item: "SPP Bulanan",
            bulan: mCol.monthName,
            tahun: mCol.year,
            nominal: amountClean
          }
        })
      })

      studentPaymentCount++
      totalPembayaranSeeded++
    }

    console.log(`   └─ Berhasil menyinkronkan ${studentPaymentCount} transaksi SPP.`)
  }

  console.log("\n==========================================================")
  console.log("✅ SEEDING DATA ANGKATAN AGUSTUS 2024 SELESAI DENGAN SUKSES!")
  console.log(`📊 Ringkasan:`)
  console.log(`   - Periode Pendaftaran       : ${periode.nama}`)
  console.log(`   - Kelas Target              : ${targetKelas.nama}`)
  console.log(`   - Total Siswa Dimasukkan    : ${totalSiswaSeeded}`)
  console.log(`   - Total Transaksi SPP Masuk : ${totalPembayaranSeeded}`)
  console.log("==========================================================")
}

seedAgustus2024()
