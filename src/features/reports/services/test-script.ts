import { ReportService } from "./report.service"

async function main() {
  try {
    const res = await ReportService.getReportData({
      tahun: 2026,
      bulanAwal: "Jan",
      bulanAkhir: "Des",
      kelas: "Tahsin Lanjutan",
      kelompok: "semua"
    })
    console.log("SUCCESS:", JSON.stringify(res, null, 2))
  } catch (err) {
    console.error("ERROR EXCEPTION:", err)
  }
}

main()
