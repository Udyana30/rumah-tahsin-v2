import { execSync } from "child_process"
import * as path from "path"

async function runMasterSeed() {
  console.log("==========================================================")
  console.log("🚀 MEMULAI SEEDING MASSAL SELURUH DATA SISTEM RUMAH TAHSIN")
  console.log("==========================================================")

  const scripts = [
    ".data-seed/code/seed-master-periode-kelas.ts",
    ".data-seed/code/2024/akt-agustus-24.ts",
    ".data-seed/code/2024/akt-desember-24.ts"
  ]

  for (let i = 0; i < scripts.length; i++) {
    const scriptPath = path.resolve(process.cwd(), scripts[i])
    console.log(`\n▶ [${i + 1}/${scripts.length}] Mengisi Data via: ${scripts[i]}...`)
    
    try {
      execSync(`npx ts-node "${scriptPath}"`, { stdio: "inherit" })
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
