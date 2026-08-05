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

// Master Periode Pendaftaran (Angkatan 32 [Agustus 2024] s/d Angkatan 61 [Januari 2027])
const PERIODE_DATA = [
  // --- Tahun 2024 (Angkatan 32 - 36) ---
  { nama: "Angkatan 32 (Agustus 2024)", tanggalMulai: new Date("2024-08-01"), tanggalSelesai: new Date("2024-08-31"), bulanMulaiSpp: new Date("2024-08-01"), aktif: false },
  { nama: "Angkatan 33 (September 2024)", tanggalMulai: new Date("2024-09-01"), tanggalSelesai: new Date("2024-09-30"), bulanMulaiSpp: new Date("2024-09-01"), aktif: false },
  { nama: "Angkatan 34 (Oktober 2024)", tanggalMulai: new Date("2024-10-01"), tanggalSelesai: new Date("2024-10-31"), bulanMulaiSpp: new Date("2024-10-01"), aktif: false },
  { nama: "Angkatan 35 (November 2024)", tanggalMulai: new Date("2024-11-01"), tanggalSelesai: new Date("2024-11-30"), bulanMulaiSpp: new Date("2024-11-01"), aktif: false },
  { nama: "Angkatan 36 (Desember 2024)", tanggalMulai: new Date("2024-12-01"), tanggalSelesai: new Date("2024-12-31"), bulanMulaiSpp: new Date("2024-12-01"), aktif: false },

  // --- Tahun 2025 (Angkatan 37 - 48) ---
  { nama: "Angkatan 37 (Januari 2025)", tanggalMulai: new Date("2025-01-01"), tanggalSelesai: new Date("2025-01-31"), bulanMulaiSpp: new Date("2025-01-01"), aktif: false },
  { nama: "Angkatan 38 (Februari 2025)", tanggalMulai: new Date("2025-02-01"), tanggalSelesai: new Date("2025-02-28"), bulanMulaiSpp: new Date("2025-02-01"), aktif: false },
  { nama: "Angkatan 39 (Maret 2025)", tanggalMulai: new Date("2025-03-01"), tanggalSelesai: new Date("2025-03-31"), bulanMulaiSpp: new Date("2025-03-01"), aktif: false },
  { nama: "Angkatan 40 (April 2025)", tanggalMulai: new Date("2025-04-01"), tanggalSelesai: new Date("2025-04-30"), bulanMulaiSpp: new Date("2025-04-01"), aktif: false },
  { nama: "Angkatan 41 (Mei 2025)", tanggalMulai: new Date("2025-05-01"), tanggalSelesai: new Date("2025-05-31"), bulanMulaiSpp: new Date("2025-05-01"), aktif: false },
  { nama: "Angkatan 42 (Juni 2025)", tanggalMulai: new Date("2025-06-01"), tanggalSelesai: new Date("2025-06-30"), bulanMulaiSpp: new Date("2025-06-01"), aktif: false },
  { nama: "Angkatan 43 (Juli 2025)", tanggalMulai: new Date("2025-07-01"), tanggalSelesai: new Date("2025-07-31"), bulanMulaiSpp: new Date("2025-07-01"), aktif: false },
  { nama: "Angkatan 44 (Agustus 2025)", tanggalMulai: new Date("2025-08-01"), tanggalSelesai: new Date("2025-08-31"), bulanMulaiSpp: new Date("2025-08-01"), aktif: false },
  { nama: "Angkatan 45 (September 2025)", tanggalMulai: new Date("2025-09-01"), tanggalSelesai: new Date("2025-09-30"), bulanMulaiSpp: new Date("2025-09-01"), aktif: false },
  { nama: "Angkatan 46 (Oktober 2025)", tanggalMulai: new Date("2025-10-01"), tanggalSelesai: new Date("2025-10-31"), bulanMulaiSpp: new Date("2025-10-01"), aktif: false },
  { nama: "Angkatan 47 (November 2025)", tanggalMulai: new Date("2025-11-01"), tanggalSelesai: new Date("2025-11-30"), bulanMulaiSpp: new Date("2025-11-01"), aktif: false },
  { nama: "Angkatan 48 (Desember 2025)", tanggalMulai: new Date("2025-12-01"), tanggalSelesai: new Date("2025-12-31"), bulanMulaiSpp: new Date("2025-12-01"), aktif: false },

  // --- Tahun 2026 (Angkatan 49: Januari 2026 - Tanggal Awal & Akhir Bulan) ---
  { nama: "Angkatan 49 (Januari 2026)", tanggalMulai: new Date("2026-01-01"), tanggalSelesai: new Date("2026-01-31"), bulanMulaiSpp: new Date("2026-01-01"), aktif: false },

  // --- Tahun 2026 & 2027 (Angkatan 50 - 61: Berdasarkan Referensi Tabel) ---
  {
    nama: "Angkatan 50 (Februari 2026)",
    tanggalMulai: new Date("2025-12-15"),
    tanggalSelesai: new Date("2026-01-16"),
    tanggalTemuPerdana: new Date("2026-01-18"),
    tanggalKelasPerdana: new Date("2026-01-27"),
    bulanMulaiSpp: new Date("2026-02-01"),
    aktif: false
  },
  {
    nama: "Angkatan 51 (Maret 2026)",
    tanggalMulai: new Date("2026-01-19"),
    tanggalSelesai: new Date("2026-02-13"),
    tanggalTemuPerdana: new Date("2026-02-15"),
    tanggalKelasPerdana: new Date("2026-02-24"),
    bulanMulaiSpp: new Date("2026-03-01"),
    aktif: false
  },
  {
    nama: "Angkatan 52 (April 2026)",
    tanggalMulai: new Date("2026-02-16"),
    tanggalSelesai: new Date("2026-03-13"),
    tanggalTemuPerdana: new Date("2026-03-15"),
    tanggalKelasPerdana: new Date("2026-04-07"),
    bulanMulaiSpp: new Date("2026-04-01"),
    aktif: false
  },
  {
    nama: "Angkatan 53 (Mei 2026)",
    tanggalMulai: new Date("2026-03-30"),
    tanggalSelesai: new Date("2026-04-24"),
    tanggalTemuPerdana: new Date("2026-04-26"),
    tanggalKelasPerdana: new Date("2026-05-05"),
    bulanMulaiSpp: new Date("2026-05-01"),
    aktif: false
  },
  {
    nama: "Angkatan 54 (Juni 2026)",
    tanggalMulai: new Date("2026-04-27"),
    tanggalSelesai: new Date("2026-05-22"),
    tanggalTemuPerdana: new Date("2026-05-24"),
    tanggalKelasPerdana: new Date("2026-06-09"),
    bulanMulaiSpp: new Date("2026-06-01"),
    aktif: false
  },
  {
    nama: "Angkatan 55 (Juli 2026)",
    tanggalMulai: new Date("2026-06-01"),
    tanggalSelesai: new Date("2026-06-26"),
    tanggalTemuPerdana: new Date("2026-06-28"),
    tanggalKelasPerdana: new Date("2026-07-07"),
    bulanMulaiSpp: new Date("2026-07-01"),
    aktif: false
  },
  {
    nama: "Angkatan 56 (Agustus 2026)",
    tanggalMulai: new Date("2026-06-29"),
    tanggalSelesai: new Date("2026-07-24"),
    tanggalTemuPerdana: new Date("2026-07-26"),
    tanggalKelasPerdana: new Date("2026-08-04"),
    bulanMulaiSpp: new Date("2026-08-01"),
    aktif: true
  },
  {
    nama: "Angkatan 57 (September 2026)",
    tanggalMulai: new Date("2026-07-27"),
    tanggalSelesai: new Date("2026-08-21"),
    tanggalTemuPerdana: new Date("2026-08-23"),
    tanggalKelasPerdana: new Date("2026-09-01"),
    bulanMulaiSpp: new Date("2026-09-01"),
    aktif: false
  },
  {
    nama: "Angkatan 58 (Oktober 2026)",
    tanggalMulai: new Date("2026-08-24"),
    tanggalSelesai: new Date("2026-09-18"),
    tanggalTemuPerdana: new Date("2026-09-20"),
    tanggalKelasPerdana: new Date("2026-10-06"),
    bulanMulaiSpp: new Date("2026-10-01"),
    aktif: false
  },
  {
    nama: "Angkatan 59 (November 2026)",
    tanggalMulai: new Date("2026-09-21"),
    tanggalSelesai: new Date("2026-10-23"),
    tanggalTemuPerdana: new Date("2026-10-25"),
    tanggalKelasPerdana: new Date("2026-11-03"),
    bulanMulaiSpp: new Date("2026-11-01"),
    aktif: false
  },
  {
    nama: "Angkatan 60 (Desember 2026)",
    tanggalMulai: new Date("2026-10-26"),
    tanggalSelesai: new Date("2026-11-20"),
    tanggalTemuPerdana: new Date("2026-11-22"),
    tanggalKelasPerdana: new Date("2026-12-01"),
    bulanMulaiSpp: new Date("2026-12-01"),
    aktif: false
  },
  {
    nama: "Angkatan 61 (Januari 2027)",
    tanggalMulai: new Date("2026-11-23"),
    tanggalSelesai: new Date("2026-12-18"),
    tanggalTemuPerdana: new Date("2026-12-20"),
    tanggalKelasPerdana: new Date("2027-01-05"),
    bulanMulaiSpp: new Date("2027-01-01"),
    aktif: false
  }
]

// Data Master Kelas Tahsin
const KELAS_DATA = [
  {
    nama: "Tahsin Dasar",
    slug: "tahsin-dasar",
    deskripsi: "Kelas Tahsin tingkat dasar untuk memperbaiki makhraj & tajwid awal.",
    biaya: 150000,
    kapasitas: 3000,
    jadwal: ["Senin", "Rabu"],
    aktif: true,
    formSchema: [
      { id: "nama", type: "text", label: "Nama Lengkap", required: true },
      { id: "jenisKelamin", type: "select", label: "Jenis Kelamin", options: ["Laki-laki", "Perempuan"], required: true },
      { id: "whatsapp", type: "text", label: "Nomor WhatsApp", required: true }
    ]
  },
  {
    nama: "Tahsin Tahfidz",
    slug: "tahsin-tahfidz",
    deskripsi: "Kelas gabungan perbaikan bacaan dan hafalan Al-Qur'an.",
    biaya: 150000,
    kapasitas: 3000,
    jadwal: ["Selasa", "Kamis"],
    aktif: true,
    formSchema: [
      { id: "nama", type: "text", label: "Nama Lengkap", required: true },
      { id: "jenisKelamin", type: "dropdown", label: "Jenis Kelamin", options: ["Laki-laki", "Perempuan"], required: true },
      { id: "whatsapp", type: "text", label: "Nomor WhatsApp", required: true }
    ]
  },
  {
    nama: "Kelas Lanjutan",
    slug: "kelas-lanjutan",
    deskripsi: "Kelas tingkat lanjutan untuk santri yang telah lulus kelas Tahsin Dasar / Tahsin Tahfidz.",
    biaya: 150000,
    kapasitas: 3000,
    jadwal: ["Sabtu", "Minggu"],
    aktif: true,
    formSchema: [
      { id: "nama", type: "text", label: "Nama Lengkap", required: true },
      { id: "jenisKelamin", type: "select", label: "Jenis Kelamin", options: ["Laki-laki", "Perempuan"], required: true }
    ]
  }
]

async function seedMasterPeriodeKelas() {
  console.log("==========================================================")
  console.log("🏛️  MEMULAI SEEDING DATA MASTER PERIODE & KELAS TAHSIN")
  console.log("==========================================================")

  // 1. Seed Seluruh Periode Pendaftaran (Angkatan 32 - 61)
  const periodeMap = new Map<string, string>()

  for (const item of PERIODE_DATA) {
    let p = await prisma.periodePendaftaran.findFirst({
      where: { nama: item.nama }
    })

    if (!p) {
      p = await prisma.periodePendaftaran.create({
        data: item
      })
      console.log(`✨ Periode Dibuat: "${p.nama}" (Aktif: ${p.aktif})`)
    } else {
      p = await prisma.periodePendaftaran.update({
        where: { id: p.id },
        data: item
      })
      console.log(`🔄 Periode Diperbarui: "${p.nama}"`)
    }
    periodeMap.set(p.nama, p.id)
  }

  const defaultPeriodeId = periodeMap.get("Angkatan 56 (Agustus 2026)") || Array.from(periodeMap.values())[0]

  // 2. Seed Master Kelas Tahsin
  const kelasMap = new Map<string, string>()

  for (const kItem of KELAS_DATA) {
    let k = await prisma.kelas.findFirst({
      where: { slug: kItem.slug }
    })

    const payload = {
      ...kItem,
      periodeId: defaultPeriodeId
    }

    if (!k) {
      k = await prisma.kelas.create({
        data: payload
      })
      console.log(`🏫 Kelas Dibuat: ${k.nama} (${k.slug}) - Biaya: Rp ${k.biaya.toLocaleString("id-ID")}`)
    } else {
      k = await prisma.kelas.update({
        where: { id: k.id },
        data: payload
      })
      console.log(`🔄 Kelas Diperbarui: ${k.nama} (${k.slug})`)
    }
    kelasMap.set(k.slug, k.id)
  }

  // 3. Konfigurasi Relasi Prerequisite (Kelas Lanjutan mensyaratkan Tahsin Dasar / Tahsin Tahfidz)
  const kelasTahsinDasarId = kelasMap.get("tahsin-dasar")
  const kelasTahsinTahfidzId = kelasMap.get("tahsin-tahfidz")
  const kelasLanjutanId = kelasMap.get("kelas-lanjutan")

  if (kelasLanjutanId && (kelasTahsinDasarId || kelasTahsinTahfidzId)) {
    const prerequisites = [kelasTahsinDasarId, kelasTahsinTahfidzId].filter(Boolean) as string[]
    await prisma.kelas.update({
      where: { id: kelasLanjutanId },
      data: {
        formSchema: [
          ...KELAS_DATA.find((k) => k.slug === "kelas-lanjutan")!.formSchema,
          {
            id: "prerequisiteClassIds",
            type: "prerequisite",
            label: "Prasyarat Kelulusan Kelas",
            options: prerequisites,
            required: true
          }
        ]
      }
    })
    console.log("🔗 Relasi Prerequisite Kelas Lanjutan Berhasil Dikonfigurasi.")
  }

  console.log("\n==========================================================")
  console.log("✅ SEEDING DATA MASTER PERIODE & KELAS SELESAI SUKSES!")
  console.log(`📊 Ringkasan:`)
  console.log(`   - Periode Pendaftaran : ${PERIODE_DATA.length} Periode`)
  console.log(`   - Kelas Master       : ${KELAS_DATA.length} Kelas`)
  console.log("==========================================================")
}

seedMasterPeriodeKelas()
  .catch((e) => {
    console.error("❌ Gagal menjalankan seedMasterPeriodeKelas:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
