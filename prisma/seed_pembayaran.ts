import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

const SPP_NOMINAL = 150000

async function main() {
  console.log("=== RESET & SEED SISWA & PEMBAYARAN SPP ===")

  // 1. Hapus SELURUH data transaksi & siswa lama untuk pembersihan total
  await prisma.auditLog.deleteMany({})
  await prisma.detailPembayaran.deleteMany({})
  await prisma.pembayaran.deleteMany({})
  await prisma.pendaftarDinamis.deleteMany({})
  await prisma.siswaKelas.deleteMany({})
  await prisma.siswaKelompok.deleteMany({})
  await prisma.siswa.deleteMany({})
  console.log("✔ Seluruh data siswa, kelas junction, kelompok junction, dan pembayaran lama berhasil dihapus.")

  // 2. Pastikan Periode, Kelas, dan Kelompok Induk Tersedia
  let period = await prisma.periodePendaftaran.findFirst({ where: { aktif: true } })
  if (!period) {
    period = await prisma.periodePendaftaran.create({
      data: { nama: "Periode 2026", aktif: true }
    })
  }

  let kelas = await prisma.kelas.findFirst({ where: { nama: "Tahsin Dasar" } })
  if (!kelas) {
    kelas = await prisma.kelas.create({
      data: {
        nama: "Tahsin Dasar",
        slug: "tahsin-dasar",
        biaya: SPP_NOMINAL,
        kapasitas: 30,
        periodeId: period.id
      }
    })
  }

  let kelompok = await prisma.kelompok.findFirst({ where: { kelasId: kelas.id } })
  if (!kelompok) {
    kelompok = await prisma.kelompok.create({
      data: {
        nama: "Kelompok Dasar A",
        kelasId: kelas.id
      }
    })
  }

  // 3. Konfigurasi 3 Siswa Baru dengan Bulan Masuk (tanggalDaftar) Berbeda di Tahun 2026:
  // - Siswa 1 (Ahmad Fulan): Masuk Jan 2026 -> Bayar Jan s/d Jul 2026 (7 bulan - Lunas s/d Juli)
  // - Siswa 2 (Budi Santoso): Masuk Feb 2026 -> Bayar Feb s/d Mei 2026 (4 bulan - Lunas s/d Mei)
  // - Siswa 3 (Citra Dewi): Masuk Mar 2026 -> Bayar Mar s/d Jun 2026 (4 bulan - Lunas s/d Juni)
  const studentsConfig = [
    {
      nis: "2026001",
      nama: "Ahmad Fulan",
      whatsapp: "6281234567891",
      tanggalDaftar: new Date("2026-01-15"),
      bulanMasukLabel: "Januari 2026",
      paidMonths: ["Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "Mei 2026", "Jun 2026", "Jul 2026"],
      label: "Lunas s/d Bulan Juli 2026"
    },
    {
      nis: "2026002",
      nama: "Budi Santoso",
      whatsapp: "6281234567892",
      tanggalDaftar: new Date("2026-02-10"),
      bulanMasukLabel: "Februari 2026",
      paidMonths: ["Feb 2026", "Mar 2026", "Apr 2026", "Mei 2026"],
      label: "Lunas s/d Bulan Mei 2026"
    },
    {
      nis: "2026003",
      nama: "Citra Dewi",
      whatsapp: "6281234567893",
      tanggalDaftar: new Date("2026-03-05"),
      bulanMasukLabel: "Maret 2026",
      paidMonths: ["Mar 2026", "Apr 2026", "Mei 2026", "Jun 2026"],
      label: "Lunas s/d Bulan Juni 2026"
    }
  ]

  console.log("\n=== MEMBUAT DATA SISWA & TRANSAKSI SPP ===")
  for (const item of studentsConfig) {
    // A. Create Student
    const student = await prisma.siswa.create({
      data: {
        nis: item.nis,
        nama: item.nama,
        status: "Aktif",
        whatsapp: item.whatsapp,
        jenisKelamin: "Laki_laki",
        ttl: "Jakarta, 01 Jan 2000",
        alamat: "Jl. Tahsin Al Fatih No. " + item.nis.slice(-2),
        tanggalDaftar: item.tanggalDaftar,
        periodeId: period.id,
        siswaKelas: { create: { kelasId: kelas.id } },
        siswaKelompok: { create: { kelompokId: kelompok.id } }
      }
    })
    console.log(`✔ [Siswa] ${student.nama} (${student.nis}) - Bulan Masuk: ${item.bulanMasukLabel}`)

    // B. Create Validated Payment for paid months
    const months = item.paidMonths
    const totalAmount = months.length * SPP_NOMINAL
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "")
    const randomDigits = Math.floor(1000 + Math.random() * 9000).toString()
    const txId = `TRX-${dateStr}-${student.nis}-${randomDigits}`

    const keteranganStr = months.length === 1
      ? `SPP ${months[0]}`
      : `SPP ${months[0]} - ${months[months.length - 1]}`

    await prisma.pembayaran.create({
      data: {
        id: txId,
        nis: student.nis,
        total: totalAmount,
        keterangan: keteranganStr,
        tanggal: new Date(),
        status: "Tervalidasi",
        validatedBy: "Super Admin Tahsin",
        validatedAt: new Date(),
        detailPembayaran: {
          create: months.map((b) => ({
            item: `SPP ${b}`,
            bulan: b,
            tahun: 2026,
            nominal: SPP_NOMINAL
          }))
        }
      }
    })
    console.log(`   └─ [Pembayaran] Total: Rp ${totalAmount.toLocaleString('id-ID')} -> ${item.label} (${months.join(", ")})`)
  }

  console.log("\n=== RESET & SEEDING SELESAI DENGAN SUKSES ===")
}

main()
  .catch((e) => {
    console.error("Gagal melakukan reset & seed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
