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

// Data Master Periode Pendaftaran (Angkatan 53-61 & Histori 2024)
const PERIODE_DATA = [
  {
    nama: "Agustus 2024",
    tanggalMulai: new Date("2024-08-01"),
    tanggalSelesai: new Date("2024-08-31"),
    bulanMulaiSpp: new Date("2024-08-01"),
    aktif: false
  },
  {
    nama: "Desember 2024",
    tanggalMulai: new Date("2024-12-01"),
    tanggalSelesai: new Date("2024-12-31"),
    bulanMulaiSpp: new Date("2024-12-01"),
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
    kapasitas: 45,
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
    kapasitas: 100,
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
    kapasitas: 45,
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

  // 1. Seed Seluruh Periode Pendaftaran (Angkatan 53-61 & Histori)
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
