import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import dotenv from "dotenv"

dotenv.config()

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error("DATABASE_URL tidak ditemukan di file .env")
}

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function seedThreeClasses() {
  console.log("==========================================================")
  console.log("🌱 MEMULAI SEEDING 3 DATA KELAS (HARGA Rp 150.000)")
  console.log("==========================================================")

  try {
    // 1. Dapatkan atau buat PeriodePendaftaran aktif
    let activePeriode = await prisma.periodePendaftaran.findFirst({
      where: { aktif: true }
    })

    if (!activePeriode) {
      activePeriode = await prisma.periodePendaftaran.findFirst({
        orderBy: { createdAt: "desc" }
      })
    }

    if (!activePeriode) {
      activePeriode = await prisma.periodePendaftaran.create({
        data: {
          nama: "Gelombang I - 2026",
          aktif: true,
          tanggalMulai: new Date(),
          bulanMulaiSpp: new Date()
        }
      })
      console.log(`📌 Periode Baru Dibuat: ${activePeriode.nama}`)
    } else {
      console.log(`📌 Menggunakan Periode Pendaftaran: ${activePeriode.nama}`)
    }

    const TARIF_SPP_150K = 150000

    // 2. Buat Kelas 1: Tahsin Dasar
    const tahsinDasar = await prisma.kelas.upsert({
      where: { slug: "tahsin-dasar" },
      update: {
        biaya: TARIF_SPP_150K,
        aktif: true,
        periodeId: activePeriode.id
      },
      create: {
        nama: "Tahsin Dasar",
        slug: "tahsin-dasar",
        deskripsi: "Kelas Tahsin tingkat dasar untuk memperbaiki makhraj & tajwid awal.",
        biaya: TARIF_SPP_150K,
        kapasitas: 45,
        jadwal: ["Senin", "Rabu"],
        aktif: true,
        periodeId: activePeriode.id,
        formSchema: [
          { id: "nama", label: "Nama Lengkap", type: "text", required: true },
          { id: "jenisKelamin", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"], required: true },
          { id: "whatsapp", label: "Nomor WhatsApp", type: "text", required: true }
        ]
      }
    })
    console.log(`✅ [1/3] Kelas Berhasil Dibuat/Update: ${tahsinDasar.nama} (Rp ${tahsinDasar.biaya.toLocaleString("id-ID")})`)

    // 3. Buat Kelas 2: Tahsin Tahfidz
    const tahsinTahfidz = await prisma.kelas.upsert({
      where: { slug: "tahsin-tahfidz" },
      update: {
        biaya: TARIF_SPP_150K,
        aktif: true,
        periodeId: activePeriode.id
      },
      create: {
        nama: "Tahsin Tahfidz",
        slug: "tahsin-tahfidz",
        deskripsi: "Kelas gabungan perbaikan bacaan dan hafalan Al-Qur'an.",
        biaya: TARIF_SPP_150K,
        kapasitas: 45,
        jadwal: ["Selasa", "Kamis"],
        aktif: true,
        periodeId: activePeriode.id,
        formSchema: [
          { id: "nama", label: "Nama Lengkap", type: "text", required: true },
          { id: "jenisKelamin", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"], required: true },
          { id: "whatsapp", label: "Nomor WhatsApp", type: "text", required: true }
        ]
      }
    })
    console.log(`✅ [2/3] Kelas Berhasil Dibuat/Update: ${tahsinTahfidz.nama} (Rp ${tahsinTahfidz.biaya.toLocaleString("id-ID")})`)

    // 4. Buat Kelas 3: Kelas Lanjutan (Kelas Bertingkat)
    const kelasLanjutan = await prisma.kelas.upsert({
      where: { slug: "kelas-lanjutan" },
      update: {
        biaya: TARIF_SPP_150K,
        aktif: true,
        periodeId: activePeriode.id
      },
      create: {
        nama: "Kelas Lanjutan",
        slug: "kelas-lanjutan",
        deskripsi: "Kelas tingkat lanjutan untuk santri yang telah lulus kelas Tahsin Dasar / Tahsin Tahfidz.",
        biaya: TARIF_SPP_150K,
        kapasitas: 45,
        jadwal: ["Sabtu", "Minggu"],
        aktif: true,
        periodeId: activePeriode.id,
        formSchema: [
          { id: "nama", label: "Nama Lengkap", type: "text", required: true },
          { id: "jenisKelamin", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"], required: true }
        ]
      }
    })
    console.log(`✅ [3/3] Kelas Berhasil Dibuat/Update: ${kelasLanjutan.nama} (Rp ${kelasLanjutan.biaya.toLocaleString("id-ID")}) [Bertingkat]`)

    // 5. Relasi Bertingkat (Prerequisite Constraints)
    // Kelas Lanjutan membutuhkan Prerequisite dari Tahsin Dasar atau Tahsin Tahfidz
    await prisma.kelasPrerequisite.deleteMany({
      where: { childKelasId: kelasLanjutan.id }
    })

    await prisma.kelasPrerequisite.createMany({
      data: [
        { childKelasId: kelasLanjutan.id, parentKelasId: tahsinDasar.id },
        { childKelasId: kelasLanjutan.id, parentKelasId: tahsinTahfidz.id }
      ]
    })
    console.log(`🔗 Relasi Bertingkat Berhasil Dihubungkan: ${kelasLanjutan.nama} memerlukan kelulusan dari ${tahsinDasar.nama} / ${tahsinTahfidz.nama}.`)

    console.log("\n==========================================================")
    console.log("🎉 SEEDING 3 KELAS SELESAI DENGAN SUKSES!")
    console.log("==========================================================")
  } catch (error) {
    console.error("❌ Gagal membuat data kelas:", error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

seedThreeClasses()
