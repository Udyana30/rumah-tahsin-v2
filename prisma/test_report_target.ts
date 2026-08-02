import 'dotenv/config'
import { ReportService } from '../src/features/reports/services/report.service.js'

async function main() {
  console.log("=== Testing ReportService Target Calculation ===")
  const res = await ReportService.getReportData({
    tahun: 2026,
    bulanAwal: "Jan",
    bulanAkhir: "Jan",
    kelas: "semua",
    kelompok: "semua"
  })

  console.log("Mode:", res.mode)
  console.log("Bulan:", res.bulan)
  console.log("Rows:", JSON.stringify(res.rows, null, 2))

  let totalPemasukan = 0
  let totalTarget = 0
  res.rows.forEach((r: any) => {
    totalPemasukan += r.total || 0
    totalTarget += r.target || 0
  })

  console.log("\nSummary Metrics for Jan - Jan 2026:")
  console.log(`- Total Pemasukan: Rp ${totalPemasukan.toLocaleString('id-ID')}`)
  console.log(`- Target Periode : Rp ${totalTarget.toLocaleString('id-ID')}`)
  console.log(`- Pencapaian SPP : ${totalTarget > 0 ? ((totalPemasukan / totalTarget) * 100).toFixed(1) : 0}%`)
}

main().catch(console.error)
