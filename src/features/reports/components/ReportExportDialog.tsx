"use client"

import * as React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Printer, FileSpreadsheet, FileDown, Calendar, Filter } from "lucide-react"
import { ReportResponseData, ReportFilterState } from "../types"
import { exportReportPDF, exportReportExcel } from "../utils/export-reports"

interface ReportExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  reportData?: ReportResponseData
  filters: ReportFilterState
}

export function ReportExportDialog({
  open,
  onOpenChange,
  reportData,
  filters
}: ReportExportDialogProps) {
  const [format, setFormat] = React.useState<"pdf" | "excel">("pdf")

  const handleExport = () => {
    if (!reportData) return

    if (format === "pdf") {
      exportReportPDF(reportData, filters.bulanAwal, filters.bulanAkhir, filters.tahun)
    } else {
      exportReportExcel(reportData, filters.bulanAwal, filters.bulanAkhir, filters.tahun)
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-[95vw] bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 shadow-lg border-none text-foreground select-none">
        <DialogHeader>
          <DialogTitle className="text-base font-black flex items-center gap-2">
            <Printer className="w-4 h-4 text-rose-500" /> Cetak & Ekspor Laporan Keuangan
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pilih format dokumen laporan keuangan yang ingin diunduh berdasarkan kriteria filter aktif saat ini.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {/* Summary of Active Filters */}
          <div className="bg-card/60 p-3.5 rounded-xl border border-border/10 space-y-2 text-xs">
            <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Parameter Laporan Aktif:
            </div>
            <div className="grid grid-cols-2 gap-2 text-muted-foreground font-medium">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground/70" />
                <span>Periode: <strong className="text-foreground">{filters.bulanAwal} – {filters.bulanAkhir} {filters.tahun}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-muted-foreground/70" />
                <span>Kelas: <strong className="text-foreground">{filters.kelas === "semua" ? "Semua" : filters.kelas}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-muted-foreground/70" />
                <span>Kelompok: <strong className="text-foreground">{filters.kelompok === "semua" ? "Semua" : filters.kelompok}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <FileDown className="w-3.5 h-3.5 text-muted-foreground/70" />
                <span>Mode: <strong className="text-foreground uppercase text-[10px]">{reportData?.mode || "Summary"}</strong></span>
              </div>
            </div>
          </div>

          {/* Format Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground">Format Dokumen:</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat("pdf")}
                className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  format === "pdf"
                    ? "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-400 shadow-sm"
                    : "border-border/15 bg-card hover:bg-card/80 text-muted-foreground"
                }`}
              >
                <FileDown className="w-4 h-4 text-rose-500" />
                Dokumen PDF
              </button>

              <button
                type="button"
                onClick={() => setFormat("excel")}
                className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  format === "excel"
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shadow-sm"
                    : "border-border/15 bg-card hover:bg-card/80 text-muted-foreground"
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                Spreadsheet Excel
              </button>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2 border-t border-border/10">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="rounded-xl text-xs h-9"
          >
            Batal
          </Button>

          <Button
            onClick={handleExport}
            size="sm"
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs h-9 px-4 gap-2 font-black shadow-md cursor-pointer"
          >
            <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
              <FileDown className="w-3.5 h-3.5 text-primary-foreground stroke-[2.5]" />
            </div>
            <span>Unduh Laporan ({format.toUpperCase()})</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
