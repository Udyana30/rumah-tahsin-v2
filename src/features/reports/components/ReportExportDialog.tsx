"use client"

import * as React from "react"
import axios from "axios"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileSpreadsheet, FileDown, Calendar, Filter, Loader2 } from "lucide-react"
import { ReportResponseData, ReportFilterState } from "../types"
import { exportReportPDF, exportReportExcel } from "../utils/export-reports"
import { toast } from "sonner"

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
  const currentYear = new Date().getFullYear()
  const startYear = 2024
  
  // Realtime year options from startYear up to currentYear
  const yearOptions: number[] = React.useMemo(() => {
    return Array.from({ length: Math.max(1, currentYear - startYear + 1) }, (_, i) => currentYear - i)
  }, [currentYear])

  const [selectedTahun, setSelectedTahun] = React.useState<number | "semua">(filters.tahun)
  const [format, setFormat] = React.useState<"pdf" | "excel">("pdf")
  const [isExporting, setIsExporting] = React.useState(false)

  // Sync selected year when dialog opens or active filters change
  React.useEffect(() => {
    if (open) {
      setSelectedTahun(filters.tahun)
    }
  }, [open, filters.tahun])

  const handleExport = async () => {
    setIsExporting(true)
    try {
      if (selectedTahun === "semua") {
        // Multi-year export: fetch reports individually for 2024 up to currentYear
        const yearsList: number[] = Array.from(
          { length: Math.max(1, currentYear - startYear + 1) },
          (_, i) => startYear + i
        )

        const multiYearItems = await Promise.all(
          yearsList.map(async (y) => {
            const queryParams = new URLSearchParams({
              tahun: String(y),
              bulanAwal: "Jan",
              bulanAkhir: "Des",
              kelas: filters.kelas,
              kelompok: filters.kelompok
            }).toString()
            const res = await axios.get<ReportResponseData>(`/api/reports?${queryParams}`)
            return { tahun: y, data: res.data }
          })
        )

        if (format === "pdf") {
          await exportReportPDF(multiYearItems, "Jan", "Des", "semua")
        } else {
          exportReportExcel(multiYearItems, "Jan", "Des", "semua")
        }
      } else {
        // Single year export
        let exportData = reportData

        if (selectedTahun !== filters.tahun || !exportData) {
          const queryParams = new URLSearchParams({
            tahun: String(selectedTahun),
            bulanAwal: filters.bulanAwal,
            bulanAkhir: filters.bulanAkhir,
            kelas: filters.kelas,
            kelompok: filters.kelompok
          }).toString()

          const res = await axios.get<ReportResponseData>(`/api/reports?${queryParams}`)
          exportData = res.data
        }

        if (!exportData) {
          toast.error("Data laporan tidak tersedia untuk diunduh")
          return
        }

        if (format === "pdf") {
          await exportReportPDF(exportData, filters.bulanAwal, filters.bulanAkhir, selectedTahun)
        } else {
          exportReportExcel(exportData, filters.bulanAwal, filters.bulanAkhir, selectedTahun)
        }
      }

      onOpenChange(false)
    } catch (err) {
      console.error(err)
      toast.error("Gagal memproses ekspor laporan")
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-[95vw] bg-card rounded-2xl p-6 shadow-xl border border-border/15 text-foreground select-none">
        <DialogHeader>
          <DialogTitle className="text-base font-black flex items-center gap-2 text-foreground">
            <FileDown className="w-4 h-4 text-primary" /> Ekspor Laporan Keuangan
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pilih opsi tahun dan format dokumen rekapitulasi pembayaran SPP yang ingin diunduh.
          </DialogDescription>
        </DialogHeader>

        <div className="py-3 space-y-4">
          {/* Realtime Year Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" /> Opsi Tahun Laporan:
            </label>
            <Select
              value={String(selectedTahun)}
              onValueChange={(val) => {
                if (val === "semua") {
                  setSelectedTahun("semua")
                } else {
                  setSelectedTahun(Number(val))
                }
              }}
            >
              <SelectTrigger className="rounded-xl border-border/15 bg-background text-xs h-10 font-bold">
                <SelectValue placeholder="Pilih Opsi Tahun" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border/15 text-xs">
                <SelectItem value="semua" className="font-bold text-primary">
                  Semua Tahun (2024 s.d. {currentYear})
                </SelectItem>
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={String(y)} className="font-semibold">
                    Tahun {y} {y === currentYear ? "(Saat Ini)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Summary of Active Parameters */}
          <div className="bg-foreground/[0.025] p-3.5 rounded-xl border border-border/10 space-y-2 text-xs">
            <div className="font-black text-foreground text-[10px] uppercase tracking-wider text-primary">
              Ringkasan Parameter Laporan:
            </div>
            <div className="grid grid-cols-2 gap-2 text-muted-foreground font-medium text-[11px]">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground/70" />
                <span>Periode: <strong className="text-foreground">{selectedTahun === "semua" ? "Jan – Des" : `${filters.bulanAwal} – ${filters.bulanAkhir}`}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-muted-foreground/70" />
                <span>Kelas: <strong className="text-foreground">{filters.kelas === "semua" ? "Semua" : filters.kelas}</strong></span>
              </div>
              <div className="flex items-center gap-1.5 col-span-2">
                <Filter className="w-3.5 h-3.5 text-muted-foreground/70" />
                <span>Kelompok: <strong className="text-foreground">{filters.kelompok === "semua" ? "Semua" : filters.kelompok}</strong></span>
              </div>
            </div>
          </div>

          {/* Format Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Format Dokumen:</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat("pdf")}
                className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  format === "pdf"
                    ? "border-primary bg-primary/10 text-primary shadow-xs"
                    : "border-border/15 bg-background hover:bg-foreground/5 text-muted-foreground"
                }`}
              >
                <FileDown className="w-4 h-4 text-primary" />
                Dokumen PDF
              </button>

              <button
                type="button"
                onClick={() => setFormat("excel")}
                className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  format === "excel"
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shadow-xs"
                    : "border-border/15 bg-background hover:bg-foreground/5 text-muted-foreground"
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                Spreadsheet Excel
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer: Action Button Only (No Cancel button per specification) */}
        <div className="pt-3 border-t border-border/10 flex justify-end">
          <Button
            onClick={handleExport}
            disabled={isExporting}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs h-10 px-4 gap-2 font-black shadow-md cursor-pointer justify-center"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memproses Unduhan...</span>
              </>
            ) : (
              <>
                <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
                  <FileDown className="w-3.5 h-3.5 text-primary-foreground stroke-[2.5]" />
                </div>
                <span>Unduh Laporan ({format.toUpperCase()})</span>
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
