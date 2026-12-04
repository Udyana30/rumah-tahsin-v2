"use client"

import * as React from "react"
import axios from "axios"
import useSWR from "swr"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select"
import {
  BookOpen,
  Calendar,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Layers,
  ListFilter,
  Loader2,
  Printer,
  ShieldCheck,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { Kelas, Kelompok, PaginatedStudentsResponse, Student } from "../types"
import {
  generateStudentDetailedExcel,
  generateStudentDetailedPDF,
  generateStudentSummaryExcel,
  generateStudentSummaryPDF,
  NO_CLASS_ID,
  NO_GROUP_ID,
  NO_PERIOD_ID,
  PrintablePeriod,
} from "../utils/studentReportExporter"

interface StudentPrintDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  classes: Kelas[]
  groups: Kelompok[]
}

const ALL_STUDENT_STATUSES = ["Aktif", "Cuti", "Lulus", "Keluar"] as const

const periodeFetcher = (url: string) =>
  axios.get<{ periode: PrintablePeriod[] }>(url).then((res) => res.data?.periode || [])

export function StudentPrintDialog({
  open,
  onOpenChange,
  classes,
  groups,
}: StudentPrintDialogProps) {
  const { data: periodes = [] } = useSWR<PrintablePeriod[]>(
    open ? "/api/settings/periode" : null,
    periodeFetcher,
    { revalidateOnFocus: false }
  )

  const safeClasses = React.useMemo(() => (Array.isArray(classes) ? classes : []), [classes])
  const safeGroups = React.useMemo(() => (Array.isArray(groups) ? groups : []), [groups])
  const safePeriodes = React.useMemo(() => (Array.isArray(periodes) ? periodes : []), [periodes])

  const periodOptions: MultiSelectOption[] = React.useMemo(
    () => [
      ...safePeriodes.map((p) => ({ value: p.id, label: p.nama })),
      { value: NO_PERIOD_ID, label: "Tanpa Periode" },
    ],
    [safePeriodes]
  )

  const classOptions: MultiSelectOption[] = React.useMemo(
    () => [
      ...safeClasses.map((c) => ({ value: c.id, label: c.nama })),
      { value: NO_CLASS_ID, label: "Belum Masuk Kelas" },
    ],
    [safeClasses]
  )

  const groupOptions: MultiSelectOption[] = React.useMemo(
    () => [
      ...safeGroups.map((g) => ({ value: g.id, label: g.nama })),
      { value: NO_GROUP_ID, label: "Belum Masuk Kelompok" },
    ],
    [safeGroups]
  )

  const statusOptions: MultiSelectOption[] = React.useMemo(
    () => ALL_STUDENT_STATUSES.map((s) => ({ value: s, label: s })),
    []
  )

  const allPeriodIds = React.useMemo(() => periodOptions.map((o) => o.value), [periodOptions])
  const allClassIds = React.useMemo(() => classOptions.map((o) => o.value), [classOptions])
  const allGroupIds = React.useMemo(() => groupOptions.map((o) => o.value), [groupOptions])

  const [reportType, setReportType] = React.useState<"summary" | "detailed">("summary")
  const [activeAccordion, setActiveAccordion] = React.useState<"type" | "filter">("type")
  const [periodOverride, setPeriodOverride] = React.useState<string[] | null>(null)
  const [classOverride, setClassOverride] = React.useState<string[] | null>(null)
  const [groupOverride, setGroupOverride] = React.useState<string[] | null>(null)
  const [selectedStatuses, setSelectedStatuses] = React.useState<string[]>([...ALL_STUDENT_STATUSES])
  const [isGenerating, setIsGenerating] = React.useState(false)

  const selectedPeriodIds = periodOverride ?? allPeriodIds
  const selectedClassIds = classOverride ?? allClassIds
  const selectedGroupIds = groupOverride ?? allGroupIds

  const handleDialogOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setReportType("summary")
        setActiveAccordion("type")
        setPeriodOverride(null)
        setClassOverride(null)
        setGroupOverride(null)
        setSelectedStatuses([...ALL_STUDENT_STATUSES])
      }
      onOpenChange(nextOpen)
    },
    [onOpenChange]
  )

  const handleConfirmPrint = async (format: "pdf" | "excel") => {
    if (selectedPeriodIds.length === 0) return toast.error("Pilih minimal satu periode")
    if (selectedClassIds.length === 0) return toast.error("Pilih minimal satu kelas")
    if (selectedGroupIds.length === 0) return toast.error("Pilih minimal satu kelompok")
    if (selectedStatuses.length === 0) return toast.error("Pilih minimal satu status siswa")

    setIsGenerating(true)
    const toastId = toast.loading(`Mengambil seluruh data siswa untuk ${format.toUpperCase()}...`)

    try {
      const res = await axios.get<PaginatedStudentsResponse>("/api/students", {
        params: { page: 1, limit: 10000, sortBy: "name-asc" },
      })
      const allStudents: Student[] = res.data?.data || []

      const filteredStudents = allStudents.filter((s) => {
        const pid = s.periodeId || NO_PERIOD_ID
        const studentClassIds = s.kelas_ids?.length ? s.kelas_ids : [NO_CLASS_ID]
        const studentGroupIds = s.kelompok_ids?.length ? s.kelompok_ids : [NO_GROUP_ID]

        const matchPeriod = selectedPeriodIds.includes(pid)
        const matchClass = studentClassIds.some((cid) => selectedClassIds.includes(cid))
        const matchGroup = studentGroupIds.some((gid) => selectedGroupIds.includes(gid))
        const matchStatus = selectedStatuses.includes(s.status)

        return matchPeriod && matchClass && matchGroup && matchStatus
      })

      if (filteredStudents.length === 0) {
        toast.error("Tidak ada data siswa yang cocok dengan filter cetak", { id: toastId })
        setIsGenerating(false)
        return
      }

      toast.loading(`Memproses ${filteredStudents.length} data siswa...`, { id: toastId })
      await new Promise((r) => setTimeout(r, 80))

      if (reportType === "summary") {
        if (format === "pdf") {
          generateStudentSummaryPDF(filteredStudents, safePeriodes, safeClasses, selectedPeriodIds, selectedClassIds)
        } else {
          generateStudentSummaryExcel(filteredStudents, safePeriodes, safeClasses, selectedPeriodIds, selectedClassIds)
        }
      } else {
        if (format === "pdf") {
          generateStudentDetailedPDF(filteredStudents, safePeriodes, safeClasses, selectedPeriodIds, selectedClassIds)
        } else {
          generateStudentDetailedExcel(filteredStudents, safePeriodes, safeClasses, selectedPeriodIds, selectedClassIds)
        }
      }

      toast.success(
        `Laporan ${reportType === "summary" ? "Ringkasan" : "Biodata"} Siswa (${format.toUpperCase()}) berhasil diunduh!`,
        { id: toastId }
      )
      handleDialogOpenChange(false)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal mencetak laporan siswa"
      toast.error(message, { id: toastId })
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        size="2xl"
        className="w-[95vw] bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 shadow-lg border-none text-foreground select-none overflow-visible"
      >
        <DialogHeader>
          <DialogTitle className="text-base font-black">Cetak Laporan Data Siswa</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pilih tipe laporan dan kriteria filter data siswa yang ingin dicetak ke PDF atau Excel.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3">
          {/* Accordion 1: Tipe Laporan */}
          <div className="border border-border/15 rounded-xl bg-card/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setActiveAccordion((prev) => (prev === "type" ? "filter" : "type"))}
              className="w-full flex items-center justify-between p-3.5 hover:bg-card/60 transition-colors cursor-pointer text-left"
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
              <div className="p-3.5 pt-2 border-t border-border/10 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setReportType("summary")}
                    className={cn(
                      "flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer",
                      reportType === "summary"
                        ? "bg-primary/10 border-primary text-foreground shadow-xs ring-1 ring-primary/20"
                        : "bg-card/60 border-border/15 hover:bg-card text-muted-foreground"
                    )}
                  >
                    <div className="p-2 rounded-lg bg-primary/10 text-primary mt-0.5 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-foreground">Ringkasan Data Siswa</div>
                      <div className="text-[10.5px] text-muted-foreground mt-0.5 leading-snug">
                        Daftar ringkas untuk absensi &amp; administrasi cepat
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReportType("detailed")}
                    className={cn(
                      "flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer",
                      reportType === "detailed"
                        ? "bg-primary/10 border-primary text-foreground shadow-xs ring-1 ring-primary/20"
                        : "bg-card/60 border-border/15 hover:bg-card text-muted-foreground"
                    )}
                  >
                    <div className="p-2 rounded-lg bg-pink-500/10 text-pink-500 mt-0.5 shrink-0">
                      <ListFilter className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-foreground">Biodata Siswa Lengkap</div>
                      <div className="text-[10.5px] text-muted-foreground mt-0.5 leading-snug">
                        Profil lengkap santri beserta kontak wali
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Accordion 2: Filter Cetak Data (Layout 1 Kolom ke Bawah + Search Dinamis > 10 item) */}
          <div className="border border-border/15 rounded-xl bg-card/40 overflow-visible">
            <button
              type="button"
              onClick={() => setActiveAccordion((prev) => (prev === "filter" ? "type" : "filter"))}
              className="w-full flex items-center justify-between p-3.5 hover:bg-card/60 transition-colors cursor-pointer text-left rounded-xl"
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
              <div className="p-4 pt-3 border-t border-border/10 space-y-4 animate-in fade-in duration-200 overflow-visible">
                {/* Filter 1: Periode */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <Calendar className="w-3.5 h-3.5 text-rose-500" /> Periode / Angkatan
                    </span>
                    <button
                      type="button"
                      className="text-[10px] text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer"
                      onClick={() =>
                        setPeriodOverride(selectedPeriodIds.length === allPeriodIds.length ? [] : allPeriodIds)
                      }
                    >
                      {selectedPeriodIds.length === allPeriodIds.length ? "Hapus Semua" : "Pilih Semua"}
                    </button>
                  </div>
                  <MultiSelect
                    options={periodOptions}
                    value={selectedPeriodIds}
                    onChange={(val) => setPeriodOverride(val)}
                    placeholder="Pilih periode..."
                    searchThreshold={10}
                    maxDisplayedBadges={3}
                  />
                </div>

                {/* Filter 2: Kelas */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <BookOpen className="w-3.5 h-3.5 text-pink-500" /> Kelas
                    </span>
                    <button
                      type="button"
                      className="text-[10px] text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer"
                      onClick={() =>
                        setClassOverride(selectedClassIds.length === allClassIds.length ? [] : allClassIds)
                      }
                    >
                      {selectedClassIds.length === allClassIds.length ? "Hapus Semua" : "Pilih Semua"}
                    </button>
                  </div>
                  <MultiSelect
                    options={classOptions}
                    value={selectedClassIds}
                    onChange={(val) => setClassOverride(val)}
                    placeholder="Pilih kelas..."
                    searchThreshold={10}
                    maxDisplayedBadges={3}
                  />
                </div>

                {/* Filter 3: Kelompok */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <Layers className="w-3.5 h-3.5 text-indigo-500" /> Kelompok Belajar
                    </span>
                    <button
                      type="button"
                      className="text-[10px] text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer"
                      onClick={() =>
                        setGroupOverride(selectedGroupIds.length === allGroupIds.length ? [] : allGroupIds)
                      }
                    >
                      {selectedGroupIds.length === allGroupIds.length ? "Hapus Semua" : "Pilih Semua"}
                    </button>
                  </div>
                  <MultiSelect
                    options={groupOptions}
                    value={selectedGroupIds}
                    onChange={(val) => setGroupOverride(val)}
                    placeholder="Pilih kelompok..."
                    searchThreshold={10}
                    maxDisplayedBadges={3}
                  />
                </div>

                {/* Filter 4: Status Siswa */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <ShieldCheck className="w-3.5 h-3.5 text-green-500" /> Status Siswa
                    </span>
                    <button
                      type="button"
                      className="text-[10px] text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer"
                      onClick={() =>
                        setSelectedStatuses(
                          selectedStatuses.length === ALL_STUDENT_STATUSES.length ? [] : [...ALL_STUDENT_STATUSES]
                        )
                      }
                    >
                      {selectedStatuses.length === ALL_STUDENT_STATUSES.length ? "Hapus Semua" : "Pilih Semua"}
                    </button>
                  </div>
                  <MultiSelect
                    options={statusOptions}
                    value={selectedStatuses}
                    onChange={setSelectedStatuses}
                    placeholder="Pilih status siswa..."
                    searchThreshold={10}
                    maxDisplayedBadges={4}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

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
