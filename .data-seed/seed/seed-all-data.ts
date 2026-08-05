import { execSync } from "child_process"
import * as path from "path"

async function runMasterSeed() {
  console.log("==========================================================")
  console.log("🚀 MEMULAI SEEDING MASSAL SELURUH DATA SISTEM RUMAH TAHSIN")
  console.log("==========================================================")

  const scripts = [
    ".data-seed/seed/reset-database.ts",
    ".data-seed/seed/seed-periode-kelas.ts",
    ".data-seed/seed/tahfidz/seed-tahfidz-2024.ts",
    ".data-seed/seed/tahfidz/seed-tahfidz-2025.ts",
    ".data-seed/seed/tahfidz/seed-tahfidz-2026.ts",
    ".data-seed/seed/tahsin-dasar/seed-dasar-2024.ts",
    ".data-seed/seed/tahsin-dasar/seed-dasar-2025.ts",
    ".data-seed/seed/tahsin-dasar/seed-dasar-2026.ts",
    ".data-seed/seed/lanjutan/seed-lanjutan-2024.ts",
    ".data-seed/seed/lanjutan/seed-lanjutan-2025.ts",
    ".data-seed/seed/lanjutan/seed-lanjutan-2026.ts"
  ]

  for (let i = 0; i < scripts.length; i++) {
    const scriptPath = path.resolve(process.cwd(), scripts[i])
    console.log(`\n▶ [${i + 1}/${scripts.length}] Mengisi Data via: ${scripts[i]}...`)
    
    try {
      execSync(`npx tsx "${scriptPath}"`, { stdio: "inherit" })
      console.log(`✅ [${i + 1}/${scripts.length}] Selesai.`)
    } catch (error) {
      console.error(`❌ Gagal menjalankan script ${scripts[i]}:`, error)
      process.exit(1)
    }
  }

  console.log("\n==========================================================")
  console.log("🎉 SELURUH DATA MASTER & TAHFIDZ BERHASIL DI-SEED KE DATABASE!")
  console.log("==========================================================")
}

runMasterSeed()
