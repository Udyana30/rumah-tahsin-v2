import * as React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Calendar, BookOpen, ShieldCheck, Printer, FileSpreadsheet, Loader2, FileText, ListFilter, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Registrant, Kelas, PeriodePendaftaran } from "../types"
import { 
  generatePDFBackground, 
  generateExcelBackground,
  generateDetailedPDFReport,
  generateDetailedExcelReport
} from "../utils/reportExporter"
import { toast } from "sonner"

interface RegistrantPrintDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  registrants: Registrant[]
  classes: Kelas[]
  periodes: PeriodePendaftaran[]
  mutate: () => Promise<any>
}

export function RegistrantPrintDialog({
  open,
  onOpenChange,
  registrants,
  classes,
  periodes,
  mutate
}: RegistrantPrintDialogProps) {
  const safePeriodes = React.useMemo(() => Array.isArray(periodes) ? periodes : [], [periodes])
  const safeClasses = React.useMemo(() => Array.isArray(classes) ? classes : [], [classes])
  const safeRegistrants = React.useMemo(() => Array.isArray(registrants) ? registrants : [], [registrants])

  const [reportType, setReportType] = React.useState<"summary" | "detailed_form">("summary")
  const [activeAccordion, setActiveAccordion] = React.useState<"type" | "filter">("type")
  const [printSelectedPeriodes, setPrintSelectedPeriodes] = React.useState<string[]>([])
  const [printSelectedKelas, setPrintSelectedKelas] = React.useState<string[]>([])
  const [printSelectedStatuses, setPrintSelectedStatuses] = React.useState<string[]>([])
  const [isGenerating, setIsGenerating] = React.useState(false)

  // Initialize selection when open
  React.useEffect(() => {
    if (open) {
      setReportType("summary")
      setActiveAccordion("type")
      setPrintSelectedPeriodes(safePeriodes.map(p => p.id))
      setPrintSelectedKelas(safeClasses.map(c => c.id))
      setPrintSelectedStatuses(["Menunggu_Pembayaran", "Menunggu_Verifikasi", "Disetujui", "Ditolak", "Revisi_Diperlukan", "Siswa_Aktif"])
    }
  }, [open, safePeriodes, safeClasses])

  const activePeriod = React.useMemo(() => safePeriodes.find(pr => pr.aktif), [safePeriodes])
  const activePeriodId = activePeriod ? activePeriod.id : ""

  const handleToggleItem = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((x) => x !== item))
    } else {
      setList([...list, item])
    }
  }

  const getStatusLabel = (s: string) => {
    switch (s) {
      case "Disetujui": return "Disetujui"
      case "Menunggu_Verifikasi": return "Menunggu Verifikasi"
      case "Menunggu_Pembayaran": return "Menunggu Pembayaran"
      case "Revisi_Diperlukan": return "Butuh Revisi"
      case "Ditolak": return "Ditolak"
      case "Siswa_Aktif": return "Siswa Aktif"
      default: return s
    }
  }

  const handleConfirmPrint = async (format: "pdf" | "excel") => {
    if (printSelectedPeriodes.length === 0) return toast.error("Pilih minimal satu periode")
    if (printSelectedKelas.length === 0) return toast.error("Pilih minimal satu kelas")
    if (printSelectedStatuses.length === 0) return toast.error("Pilih minimal satu status")

    setIsGenerating(true)
    const toastId = toast.loading(`Mengambil data untuk laporan ${format.toUpperCase()}...`)

    try {
      const res = await mutate()
      if (!res) throw new Error("Gagal memuat data terbaru")
      const allData = res

      const printData = allData.filter((p: Registrant) => {
        const pId = p.periode_id || activePeriodId
        const isSelectedPeriod = printSelectedPeriodes.includes(pId)
        const isSelectedClass = printSelectedKelas.includes(p.kelas_id)
        const isSelectedStatus = printSelectedStatuses.includes(p.status)
        return isSelectedPeriod && isSelectedClass && isSelectedStatus
      })

      if (printData.length === 0) {
        toast.error("Tidak ada data pendaftaran yang cocok dengan filter", { id: toastId })
        setIsGenerating(false)
        return
      }

      toast.loading(`Sedang memproses ${printData.length} data pendaftaran...`, { id: toastId })

      // Yield micro-task asynchronously to keep UI responsive
      await new Promise((r) => setTimeout(r, 100))

      try {
        if (reportType === "summary") {
          if (format === "pdf") {
            generatePDFBackground(printData, safePeriodes, safeClasses, printSelectedPeriodes, printSelectedKelas, activePeriodId)
          } else {
            generateExcelBackground(printData, safePeriodes, safeClasses, printSelectedPeriodes, printSelectedKelas, activePeriodId)
          }
        } else {
          if (format === "pdf") {
            generateDetailedPDFReport(printData, safePeriodes, safeClasses, printSelectedPeriodes, printSelectedKelas, activePeriodId)
          } else {
            generateDetailedExcelReport(printData, safePeriodes, safeClasses, printSelectedPeriodes, printSelectedKelas, activePeriodId)
          }
        }
        toast.success(`Laporan ${reportType === "summary" ? "Keuangan" : "Detail"} (${format.toUpperCase()}) berhasil diunduh!`, { id: toastId })
        onOpenChange(false)
      } catch (e: any) {
        toast.error(`Gagal membuat laporan: ${e.message}`, { id: toastId })
      } finally {
        setIsGenerating(false)
      }
    } catch (e: any) {
      toast.error(e.message || "Gagal mengambil data untuk laporan", { id: toastId })
      setIsGenerating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-[95vw] bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 shadow-lg border-none text-foreground select-none">
        <DialogHeader>
          <DialogTitle className="text-base font-black">Cetak Laporan Pendaftaran Kustom</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pilih tipe laporan dan kriteria filter data pendaftaran yang ingin dicetak.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3">
          {/* ── Accordion 1: Tipe Laporan Cetak ──────────────────────── */}
          <div className="border border-border/15 rounded-xl bg-card/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setActiveAccordion((prev) => (prev === "type" ? "filter" : "type"))}
              className="w-full flex items-center justify-between p-3.5 hover:bg-card/60 transition-colors cursor-pointer text-left select-none"
            >
              <span className="text-xs font-semibold text-foreground tracking-wide">
                Tipe Laporan Cetak
              </span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 text-muted-foreground transition-transform duration-300",
                  activeAccordion === "type" && "rotate-180"
                )}
              />
            </button>

            {activeAccordion === "type" && (
              <div className="p-3.5 pt-1 border-t border-border/10 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option 1: Ringkasan Keuangan */}
                  <button
                    type="button"
                    onClick={() => setReportType("summary")}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer",
                      reportType === "summary"
                        ? "bg-primary/10 border-primary text-foreground shadow-xs ring-1 ring-primary/20"
                        : "bg-card/60 border-border/15 hover:bg-card text-muted-foreground"
                    )}
                  >
                    <div className="p-2 rounded-lg bg-primary/10 text-primary mt-0.5 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-foreground">Ringkasan Keuangan</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                        Tabel ringkas: ID, Nama, Status, Kelas, Tanggal & Biaya
                      </div>
                    </div>
                  </button>

                  {/* Option 2: Detail Formulir Lengkap */}
                  <button
                    type="button"
                    onClick={() => setReportType("detailed_form")}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer",
                      reportType === "detailed_form"
                        ? "bg-primary/10 border-primary text-foreground shadow-xs ring-1 ring-primary/20"
                        : "bg-card/60 border-border/15 hover:bg-card text-muted-foreground"
                    )}
                  >
                    <div className="p-2 rounded-lg bg-pink-500/10 text-pink-500 mt-0.5 shrink-0">
                      <ListFilter className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-foreground">Detail Formulir Lengkap</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                        Seluruh kolom input pendaftaran (dinamis per kelas)
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── Accordion 2: Filter Cetak Data ───────────────────────── */}
          <div className="border border-border/15 rounded-xl bg-card/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setActiveAccordion((prev) => (prev === "filter" ? "type" : "filter"))}
              className="w-full flex items-center justify-between p-3.5 hover:bg-card/60 transition-colors cursor-pointer text-left select-none"
            >
              <span className="text-xs font-semibold text-foreground tracking-wide">
                Filter Cetak Data
              </span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 text-muted-foreground transition-transform duration-300",
                  activeAccordion === "filter" && "rotate-180"
                )}
              />
            </button>

            {activeAccordion === "filter" && (
              <div className="p-3.5 pt-2 border-t border-border/10 grid grid-cols-1 md:grid-cols-3 gap-6 max-h-[300px] overflow-y-auto pr-1 animate-in fade-in duration-200">
                {/* Column 1: Periode */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-border/10 pb-1.5">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <Calendar className="w-3.5 h-3.5 text-rose-500" /> Periode
                    </span>
                    <button 
                      className="text-[10px] text-rose-600 font-bold hover:underline"
                      onClick={() => setPrintSelectedPeriodes(
                        printSelectedPeriodes.length === safePeriodes.length ? [] : safePeriodes.map(p => p.id)
                      )}
                    >
                      {printSelectedPeriodes.length === safePeriodes.length ? "Hapus Semua" : "Pilih Semua"}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-[190px] overflow-y-auto">
                    {safePeriodes.map((p) => (
                      <label key={p.id} className="flex items-center gap-2 cursor-pointer hover:bg-card/40 p-1.5 rounded-lg text-xs font-semibold text-muted-foreground select-none">
                        <input 
                          type="checkbox" 
                          checked={printSelectedPeriodes.includes(p.id)}
                          onChange={() => handleToggleItem(printSelectedPeriodes, setPrintSelectedPeriodes, p.id)}
                          className="rounded border-border/30 text-rose-600 focus:ring-rose-500/30 w-3.5 h-3.5"
                        />
                        <span className="truncate flex-1 text-foreground" title={p.nama}>{p.nama}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Column 2: Kelas */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-border/10 pb-1.5">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <BookOpen className="w-3.5 h-3.5 text-pink-500" /> Kelas
                    </span>
                    <button 
                      className="text-[10px] text-rose-600 font-bold hover:underline"
                      onClick={() => setPrintSelectedKelas(
                        printSelectedKelas.length === safeClasses.length ? [] : safeClasses.map(c => c.id)
                      )}
                    >
                      {printSelectedKelas.length === safeClasses.length ? "Hapus Semua" : "Pilih Semua"}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-[190px] overflow-y-auto">
                    {safeClasses.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 cursor-pointer hover:bg-card/40 p-1.5 rounded-lg text-xs font-semibold text-muted-foreground select-none">
                        <input 
                          type="checkbox" 
                          checked={printSelectedKelas.includes(c.id)}
                          onChange={() => handleToggleItem(printSelectedKelas, setPrintSelectedKelas, c.id)}
                          className="rounded border-border/30 text-rose-600 focus:ring-rose-500/30 w-3.5 h-3.5"
                        />
                        <span className="truncate flex-1 text-foreground" title={c.nama}>{c.nama}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Column 3: Status */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-border/10 pb-1.5">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <ShieldCheck className="w-3.5 h-3.5 text-green-500" /> Status
                    </span>
                    <button 
                      className="text-[10px] text-rose-600 font-bold hover:underline"
                      onClick={() => setPrintSelectedStatuses(
                        printSelectedStatuses.length === 6 ? [] : ["Menunggu_Pembayaran", "Menunggu_Verifikasi", "Disetujui", "Ditolak", "Revisi_Diperlukan", "Siswa_Aktif"]
                      )}
                    >
                      {printSelectedStatuses.length === 6 ? "Hapus Semua" : "Pilih Semua"}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-[190px] overflow-y-auto">
                    {["Menunggu_Pembayaran", "Menunggu_Verifikasi", "Disetujui", "Ditolak", "Revisi_Diperlukan", "Siswa_Aktif"].map((s) => (
                      <label key={s} className="flex items-center gap-2 cursor-pointer hover:bg-card/40 p-1.5 rounded-lg text-xs font-semibold text-muted-foreground select-none">
                        <input 
                          type="checkbox" 
                          checked={printSelectedStatuses.includes(s)}
                          onChange={() => handleToggleItem(printSelectedStatuses, setPrintSelectedStatuses, s)}
                          className="rounded border-border/30 text-rose-600 focus:ring-rose-500/30 w-3.5 h-3.5"
                        />
                        <span className="truncate flex-1 text-foreground">{getStatusLabel(s)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Dialog Action Buttons (No Batal button, Emerald Green Excel) ── */}
        <DialogFooter className="gap-2.5 pt-3 border-t border-border/10 flex justify-end">
          <Button 
            type="button"
            variant="success" 
            size="sm" 
            onClick={() => handleConfirmPrint("excel")} 
            disabled={isGenerating}
            className="text-white rounded-xl text-xs h-9 px-4 gap-2 font-black shadow-md cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
            ) : (
              <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
                <FileSpreadsheet className="w-3.5 h-3.5 text-white stroke-[2.5]" />
              </div>
            )}
            <span>Ekspor Excel</span>
          </Button>

          <Button 
            type="button"
            variant="default" 
            size="sm" 
            onClick={() => handleConfirmPrint("pdf")} 
            disabled={isGenerating}
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs h-9 px-4 gap-2 font-black shadow-md cursor-pointer transition-all active:translate-y-[1px]"
          >
            {isGenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
                <Printer className="w-3.5 h-3.5 text-primary-foreground stroke-[2.5]" />
              </div>
            )}
            <span>Cetak PDF</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
