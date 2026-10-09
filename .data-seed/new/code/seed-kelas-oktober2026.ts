/**
 * SCRIPT SEED MASTER KELAS OKTOBER 2026
 * -------------------------------------------------------------------------
 * Lokasi: .data-seed/new/code/seed-kelas-oktober2026.ts
 *
 * Menjalankan proses seeding data siswa dan pembayaran SPP bulan Oktober 2026
 * (Angkatan 58) untuk semua kelas atau kelas tertentu:
 * 1. Tahsin Dasar   -> .data-seed/new/code/seed-dasar-oktober2026.ts
 * 2. Kelas Lanjutan -> .data-seed/new/code/seed-lanjutan-oktober2026.ts
 * 3. Tahsin Tahfidz -> .data-seed/new/code/seed-tahfidz-oktober2026.ts
 *
 * Cara Penggunaan:
 * - Semua kelas:   npx tsx .data-seed/new/code/seed-kelas-oktober2026.ts
 * - Kelas tertentu: npx tsx .data-seed/new/code/seed-kelas-oktober2026.ts dasar
 *                   npx tsx .data-seed/new/code/seed-kelas-oktober2026.ts lanjutan
 *                   npx tsx .data-seed/new/code/seed-kelas-oktober2026.ts tahfidz
 */

import { seedDasarOktober2026 } from "./seed-dasar-oktober2026"
import { seedLanjutanOktober2026 } from "./seed-lanjutan-oktober2026"
import { seedTahfidzOktober2026 } from "./seed-tahfidz-oktober2026"

export async function runSeedKelasOktober2026(target?: string) {
  const mode = (target || process.argv[2] || "all").toLowerCase().trim()

  console.log("======================================================================")
  console.log("🏛️  SIM RUMAH TAHSIN - SEED KELAS BULAN OKTOBER 2026 (ANGKATAN 58)")
  console.log(`📌 Target Seeding: ${mode.toUpperCase()}`)
  console.log("======================================================================\n")

  const startTime = Date.now()

  try {
    if (mode === "dasar" || mode === "tahsin-dasar") {
      await seedDasarOktober2026()
    } else if (mode === "lanjutan" || mode === "kelas-lanjutan") {
      await seedLanjutanOktober2026()
    } else if (mode === "tahfidz" || mode === "tahsin-tahfidz") {
      await seedTahfidzOktober2026()
    } else if (mode === "all" || mode === "semua") {
      // 1. Tahsin Dasar
      console.log("🔹 [1/3] Menjalankan Seeding: Tahsin Dasar...")
      await seedDasarOktober2026()
      console.log("\n----------------------------------------------------------------------\n")

      // 2. Kelas Lanjutan
      console.log("🔹 [2/3] Menjalankan Seeding: Kelas Lanjutan...")
      await seedLanjutanOktober2026()
      console.log("\n----------------------------------------------------------------------\n")

      // 3. Tahsin Tahfidz
      console.log("🔹 [3/3] Menjalankan Seeding: Tahsin Tahfidz...")
      await seedTahfidzOktober2026()
      console.log("\n----------------------------------------------------------------------\n")
    } else {
      console.error(`❌ Opsi target "${mode}" tidak valid!`)
      console.log("Pilihan yang tersedia: all, dasar, lanjutan, tahfidz")
      process.exit(1)
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2)
    console.log("======================================================================")
    console.log(`✅ SEEDING KELAS OKTOBER 2026 SELESAI DALAM ${duration} DETIK!`)
    console.log("======================================================================")
  } catch (error) {
    console.error("❌ Terjadi kesalahan fatal saat proses seeding:", error)
    throw error
  }
}

if (require.main === module) {
  runSeedKelasOktober2026()
    .catch((err) => {
      console.error("❌ Eksekusi seed gagal:", err)
      process.exit(1)
    })
    .finally(() => {
      process.exit(0)
    })
}
