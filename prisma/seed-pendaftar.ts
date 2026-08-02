import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("Starting dummy registrant seeding...")

  // 1. Get or create active Periode
  let period = await prisma.periodePendaftaran.findFirst({
    where: { aktif: true }
  })
  if (!period) {
    period = await prisma.periodePendaftaran.create({
      data: {
        nama: "Periode Pendaftaran Gelombang 1 - 2026/2027",
        aktif: true
      }
    })
    console.log(`Created active period: ${period.nama}`)
  } else {
    console.log(`Found active period: ${period.nama}`)
  }

  // 2. Get or create Kelas
  let kelas = await prisma.kelas.findFirst()
  if (!kelas) {
    kelas = await prisma.kelas.create({
      data: {
        nama: "Tahsin Remaja/Dewasa",
        slug: "tahsin-remaja-dewasa",
        deskripsi: "Kelas Tahsin untuk usia remaja dan dewasa",
        biaya: 150000,
        kapasitas: 30,
        periodeId: period.id
      }
    })
    console.log(`Created class: ${kelas.nama}`)
  } else {
    console.log(`Found class: ${kelas.nama}`)
  }

  // 3. Create 4 dummy PendaftarDinamis with different statuses
  // Statuses: Menunggu_Pembayaran, Menunggu_Verifikasi, Disetujui, Ditolak
  const dummyPendaftar = [
    {
      id: "REG-2026-0001",
      kelasId: kelas.id,
      biaya: kelas.biaya,
      formData: {
        nama: "Budi Santoso",
        email: "budi@example.com",
        whatsapp: "081234567890",
        jenis_kelamin: "Laki-laki",
        alamat: "Jl. Merdeka No. 10, Jakarta",
        alasan_mengikuti: "Ingin memperbaiki pelafalan huruf hijaiyah dan memperlancar bacaan Al-Qur'an."
      },
      status: "Menunggu_Pembayaran",
      deleteMode: "otomatis",
      autoDeleteAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
      periodeId: period.id
    },
    {
      id: "REG-2026-0002",
      kelasId: kelas.id,
      biaya: kelas.biaya,
      formData: {
        nama: "Siti Aminah",
        email: "siti@example.com",
        whatsapp: "082345678901",
        jenis_kelamin: "Perempuan",
        alamat: "Jl. Melati No. 5, Bandung",
        alasan_mengikuti: "Ingin mempersiapkan diri menjadi pengajar Al-Qur'an anak-anak."
      },
      status: "Menunggu_Verifikasi",
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      deleteMode: "manual",
      periodeId: period.id
    },
    {
      id: "REG-2026-0003",
      kelasId: kelas.id,
      biaya: kelas.biaya,
      formData: {
        nama: "Ahmad Hidayat",
        email: "ahmad@example.com",
        whatsapp: "083456789012",
        jenis_kelamin: "Laki-laki",
        alamat: "Jl. Kenanga No. 8, Surabaya",
        alasan_mengikuti: "Mengisi waktu luang setelah pulang kerja dengan kegiatan bermanfaat."
      },
      status: "Disetujui",
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      deleteMode: "manual",
      periodeId: period.id
    },
    {
      id: "REG-2026-0004",
      kelasId: kelas.id,
      biaya: kelas.biaya,
      formData: {
        nama: "Rini Handayani",
        email: "rini@example.com",
        whatsapp: "084567890123",
        jenis_kelamin: "Perempuan",
        alamat: "Jl. Mawar No. 12, Yogyakarta",
        alasan_mengikuti: "Mengejar ketertinggalan makharijul huruf semenjak kecil."
      },
      status: "Ditolak",
      alasanTolak: "Bukti pembayaran tidak terbaca dan tidak valid setelah 2x konfirmasi.",
      deleteMode: "manual",
      periodeId: period.id
    }
  ]

  for (const data of dummyPendaftar) {
    const existing = await prisma.pendaftarDinamis.findFirst({
      where: { id: data.id }
    })
    if (!existing) {
      await prisma.pendaftarDinamis.create({
        // @ts-ignore
        data
      })
      console.log(`Pendaftar created: ${data.formData.nama} (${data.status})`)
    } else {
      await prisma.pendaftarDinamis.update({
        where: { id: data.id },
        // @ts-ignore
        data
      })
      console.log(`Pendaftar updated: ${data.formData.nama} (${data.status})`)
    }
  }

  console.log("Seeding complete.")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
