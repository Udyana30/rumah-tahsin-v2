"use client"

import * as React from "react"
import { RefreshCw, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { useReports } from "./hooks/useReports"
import { ReportFilterState } from "./types"
import { ReportStatsCards } from "./components/ReportStatsCards"
import { ReportFilterBar } from "./components/ReportFilterBar"
import { ReportMatrixTable } from "./components/ReportMatrixTable"
import { ReportExportDialog } from "./components/ReportExportDialog"
import { exportReportPDF, exportReportExcel } from "./utils/export-reports"

export function ReportListFeature() {
  const currentYear = new Date().getFullYear()

  // Filter State
  const [filters, setFilters] = React.useState<ReportFilterState>({
    tahun: currentYear,
    bulanAwal: "Jan",
    bulanAkhir: "Des",
    kelas: "semua",
    kelompok: "semua"
  })

  // Print Modal State
  const [showExportModal, setShowExportModal] = React.useState(false)

  // Fetch Report Data & Filters
  const {
    reportData,
    kelasList,
    kelompokList,
    isLoading,
    mutate
  } = useReports(filters)

  const handleFilterChange = (newFilters: Partial<ReportFilterState>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }))
  }

  // Calculate stats dynamically from reportData
  const statsList = React.useMemo(() => {
    if (!reportData || !reportData.rows) {
      return [
        { label: "Total Pemasukan", value: 0, isCurrency: true, color: "green" as const },
        { label: "Target Periode", value: 0, isCurrency: true, color: "indigo" as const },
        { label: "Pencapaian SPP", value: "0%", color: "amber" as const }
      ]
    }

    const activeBulan = reportData.bulan || []
    let totalPemasukan = 0
    let targetPeriode = 0

    reportData.rows.forEach((r: any) => {
      activeBulan.forEach((b) => {
        totalPemasukan += r[b.toLowerCase()] || 0
      })
      targetPeriode += r.target || 0
    })

    const percent = targetPeriode > 0 ? ((totalPemasukan / targetPeriode) * 100).toFixed(1) : "0"

    return [
      { label: "Total Pemasukan", value: totalPemasukan, isCurrency: true, color: "green" as const },
      { label: "Target Periode", value: targetPeriode, isCurrency: true, color: "indigo" as const },
      { label: "Pencapaian SPP", value: `${percent}%`, color: "amber" as const }
    ]
  }, [reportData])

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header (Matching RegistrantListFeature.tsx layout parity) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="text-[22px] font-black leading-tight tracking-tight text-foreground">
            Laporan Keuangan
          </h1>
          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
            Pratinjau, filter, dan unduh rekapitulasi pembayaran SPP.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => mutate()}
            disabled={isLoading}
            variant="outline"
            className="bg-card hover:bg-foreground/5 border border-border/15 text-foreground rounded-xl gap-2 font-bold text-xs h-9.5 px-3.5 shadow-sm flex items-center justify-center shrink-0 active:translate-y-[1px]"
            title="Segarkan Data"
          >
            <RefreshCw className={`w-4 h-4 text-muted-foreground ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            onClick={() => setShowExportModal(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2 font-black text-xs h-9.5 px-4 shadow-md shrink-0 active:translate-y-[1px] cursor-pointer"
          >
            <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
              <Printer className="w-3.5 h-3.5 text-primary-foreground stroke-[2.5]" />
            </div>
            <span>Cetak Laporan</span>
          </Button>
        </div>
      </div>

      <div className="relative w-full space-y-6">
        {/* Decorative Background Blurs */}
        <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

        {/* Dynamic Neumorphic Stats Cards */}
        <ReportStatsCards statsList={statsList} />

        {/* Unified Table and Filter Area */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <LoadingSpinner label="Memuat Data Laporan Keuangan" size="md" />
          </div>
        ) : (
          <div className="bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[4px_4px_8px_#0b0d12,-4px_-4px_8px_#1e2533] border border-black/5 dark:border-white/5 overflow-hidden select-none transition-all duration-300">
            {/* Filter Controls Bar */}
            <ReportFilterBar
              filters={filters}
              onFilterChange={handleFilterChange}
              kelasList={kelasList}
              kelompokList={kelompokList}
              isLoading={isLoading}
            />

            {/* Clean Divider below filter */}
            <div className="px-4 pb-3">
              <div className="h-[1px] w-full bg-black/5 dark:bg-white/5" />
            </div>

            {/* Matrix Table */}
            {reportData && (
              <ReportMatrixTable
                data={reportData}
                isLoading={isLoading}
              />
            )}
          </div>
        )}
      </div>

      {/* Export Setup Modal Popup */}
      <ReportExportDialog
        open={showExportModal}
        onOpenChange={setShowExportModal}
        reportData={reportData}
        filters={filters}
      />
    </div>
  )
}
