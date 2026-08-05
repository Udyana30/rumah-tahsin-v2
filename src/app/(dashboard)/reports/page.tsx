import { Metadata } from "next"
import { ReportListFeature } from "@/features/reports/ReportListFeature"

export const metadata: Metadata = {
  title: "Laporan Keuangan",
  description: "Pratinjau, filter, dan unduh rekapitulasi pembayaran SPP."
}

export default function ReportsPage() {
  return <ReportListFeature />
}
