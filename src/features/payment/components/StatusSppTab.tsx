"use client"

import * as React from "react"
import useSWR from "swr"
import axios from "axios"
import { AlertTriangle, BarChart3, Info, GraduationCap, UserRoundX } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { FilterSearchInput, FilterSelect } from "@/components/ui/filter-controls"
import { LoadingSpinner } from "@/components/loading-spinner"
import { useSppPerKelas } from "../hooks/usePayments"
import { usePersistedQueryState } from "@/hooks/usePersistedQueryState"
import { INDO_MONTHS_SHORT, INDO_MONTHS_LONG } from "@/utils/date-utils"
import { useRouter } from "next/navigation"
import { Pagination } from "@/components/ui/pagination"
import { FilterAkademikDialog } from "./status-spp/FilterAkademikDialog"
import { RentangWaktuDialog } from "./status-spp/RentangWaktuDialog"
import { ReminderSppDialog } from "./status-spp/ReminderSppDialog"
import { SppTableRow } from "./status-spp/SppTableRow"
import { TunggakanTableRow } from "./status-spp/TunggakanTableRow"
import { computeArrears } from "../utils/spp-arrears"
import { Kelas, Kelompok, Periode } from "../types"

type ViewMode = "rekap" | "tunggakan"

/**
 * Checks whether a student was active/enrolled in a given month of targetYear.
 */
function isStudentActiveInMonth(
  tanggalDaftarInput: Date | string | null | undefined,
  targetYear: number,
  monthIndex: number
): boolean {
  if (!tanggalDaftarInput) return true
  const d = new Date(tanggalDaftarInput)
  if (isNaN(d.getTime())) return true

  const regYear = d.getFullYear()
  const regMonth = d.getMonth()

  if (regYear < targetYear) return true
  if (regYear > targetYear) return false
  return monthIndex >= regMonth
}

// ── Arrear month filter options ──────────────────────────
const ARREAR_FILTER_OPTIONS = [
  { value: "0", label: "Semua Tunggakan" },
  { value: "1", label: "≥ 1 Bulan" },
  { value: "2", label: "≥ 2 Bulan" },
  { value: "3", label: "≥ 3 Bulan" },
]

// ── Mode Toggle Switcher (Snug opposite-side text, compact w-[98px]) ──
function SppModeToggle({
  mode, onChange,
}: { mode: ViewMode; onChange: (m: ViewMode) => void }) {
  const isMonitor = mode === "rekap"

  // w-[98px] p-1: inner width = 90px, knob = 28px (w-7). Knob x-travel = 62px
  const knobX = isMonitor ? 0 : 62

  return (
    <button
      type="button"
      onClick={() => onChange(isMonitor ? "tunggakan" : "rekap")}
      className={cn(
        "relative flex items-center w-[98px] h-9 rounded-full p-1 cursor-pointer select-none shrink-0 overflow-hidden transition-all duration-300 ease-in-out border",
        isMonitor
          ? "bg-gradient-to-r from-pink-100/90 via-pink-50 to-pink-100/80 dark:from-pink-950/40 dark:via-pink-900/30 dark:to-pink-950/40 border-pink-200 dark:border-pink-800/40 shadow-[inset_1.5px_1.5px_3px_rgba(236,72,153,0.12),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.8)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.5),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)]"
          : "bg-gradient-to-r from-red-100 via-rose-100/90 to-red-100 dark:from-red-950/60 dark:via-rose-900/50 dark:to-red-950/50 border-red-300 dark:border-red-700/60 shadow-[inset_1.5px_1.5px_3px_rgba(225,29,72,0.18),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.7)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.5),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)]"
      )}
      title={isMonitor ? "Beralih ke Mode Tunggakan" : "Beralih ke Mode Monitor"}
    >
      {/* Text RIGHT — visible when knob is on the LEFT (Monitor Mode) */}
      <div
        className={cn(
          "absolute left-[32px] right-1.5 top-0 bottom-0 flex items-center justify-center transition-all duration-200 ease-in-out pointer-events-none z-0",
          isMonitor ? "opacity-100 translate-x-0" : "opacity-0 translate-x-1"
        )}
      >
        <span className="text-[7.5px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400 whitespace-nowrap leading-none">
          MONITOR
        </span>
      </div>

      {/* Text LEFT — visible when knob is on the RIGHT (Tunggakan Mode) */}
      <div
        className={cn(
          "absolute left-1.5 right-[32px] top-0 bottom-0 flex items-center justify-center transition-all duration-200 ease-in-out pointer-events-none z-0",
          !isMonitor ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-1"
        )}
      >
        <span className="text-[7.5px] font-black uppercase tracking-wider text-red-700 dark:text-red-300 whitespace-nowrap leading-none">
          TUNGGAKAN
        </span>
      </div>

      {/* Sliding 3D Knob (Dark & Light Theme Adaptable) */}
      <motion.div
        className={cn(
          "absolute top-1 left-1 w-7 h-7 rounded-full z-10 flex items-center justify-center transition-colors duration-300 ease-in-out",
          "bg-gradient-to-b from-white via-slate-50 to-[#eef1f6] dark:from-[#252c3d] dark:via-[#1e2433] dark:to-[#161c28]",
          "border border-white/80 dark:border-white/10",
          "shadow-[1.5px_1.5px_4px_rgba(0,0,0,0.18),_-1px_-1px_3px_rgba(255,255,255,0.9),_inset_0_1px_1px_rgba(255,255,255,0.8)]",
          "dark:shadow-[2px_2px_5px_rgba(0,0,0,0.6),_-1px_-1px_3px_rgba(255,255,255,0.05),_inset_0_1px_1px_rgba(255,255,255,0.15)]"
        )}
        initial={false}
        animate={{ x: knobX }}
        transition={{ duration: 0.22, ease: "easeInOut" }}
      >
        <div className="relative w-3.5 h-3.5 flex items-center justify-center">
          <BarChart3
            className={cn(
              "w-3.5 h-3.5 text-primary shrink-0 transition-opacity duration-200 ease-in-out absolute inset-0",
              isMonitor ? "opacity-100" : "opacity-0"
            )}
          />
          <AlertTriangle
            className={cn(
              "w-3.5 h-3.5 text-rose-500 shrink-0 transition-opacity duration-200 ease-in-out absolute inset-0",
              !isMonitor ? "opacity-100" : "opacity-0"
            )}
          />
        </div>
      </motion.div>
    </button>
  )
}

const VALID_MODES: readonly ViewMode[] = ["rekap", "tunggakan"]

// ── Main Component ───────────────────────────────────────
export function StatusSppTab() {
  const router = useRouter()
  const [search, setSearch]       = React.useState("")
  const [viewMode, setViewMode]   = usePersistedQueryState<ViewMode>("mode", "rekap", VALID_MODES)
  const [arrearMinMonths, setArrearMinMonths] = React.useState("0")

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode)
    setArrearMinMonths("0")
  }

  // Academic filters
  const [selectedKelas,    setSelectedKelas]    = React.useState("semua")
  const [selectedKelompok, setSelectedKelompok] = React.useState("semua")
  const [selectedPeriode,  setSelectedPeriode]  = React.useState("semua")

  // Time range filters (for Monitor mode — RentangWaktuDialog)
  const [selectedYear, setSelectedYear] = React.useState(new Date().getFullYear())
  const [startMonth,   setStartMonth]   = React.useState(1)
  const [endMonth,     setEndMonth]     = React.useState(12)

  // Pagination
  const [page, setPage]   = React.useState(1)
  const [limit, setLimit] = React.useState(30)

  // WA Reminder
  const [reminderStudent, setReminderStudent] = React.useState<any | null>(null)

  // Remote data
  const { data: waConfig } = useSWR<any>("/api/settings/whatsapp", (url: string) =>
    axios.get(url).then((r) => r.data)
  )
  const { data: kelasList    = [] } = useSWR<Kelas[]>("/api/classes", (url: string) =>
    axios.get(url).then((r) => r.data)
  )
  const { data: kelompokList = [] } = useSWR<Kelompok[]>("/api/groups", (url: string) =>
    axios.get(url).then((r) => r.data)
  )
  const { data: periodeResponse } = useSWR<{ periode: Periode[] }>("/api/settings/periode", (url: string) =>
    axios.get(url).then((r) => r.data)
  )
  const periodeList = periodeResponse?.periode || []

  const { rows = [], isLoading } = useSppPerKelas({
    kelas: selectedKelas,
    tahun: selectedYear,
    kelompok: selectedKelompok,
    periode: selectedPeriode,
  })

  // ── Monitor mode ─────────────────────────────────────
  const filteredRows = React.useMemo(() => {
    const startIndex = startMonth - 1
    const endIndex = endMonth - 1

    const activeRows = rows.filter((r) => {
      let isActiveInRange = false
      for (let mIdx = startIndex; mIdx <= endIndex; mIdx++) {
        if (isStudentActiveInMonth(r.tanggalDaftar, selectedYear, mIdx) || r.pembayaran?.[mIdx] === 1) {
          isActiveInRange = true
          break
        }
      }
      return isActiveInRange
    })

    if (!search.trim()) return activeRows
    const q = search.toLowerCase()
    return activeRows.filter((r) => r.nama.toLowerCase().includes(q) || r.nis.toLowerCase().includes(q))
  }, [rows, search, selectedYear, startMonth, endMonth])

  const displayedMonths = React.useMemo(
    () => INDO_MONTHS_SHORT.map((name, index) => ({ name, index }))
      .filter(({ index }) => index >= startMonth - 1 && index <= endMonth - 1),
    [startMonth, endMonth]
  )

  // ── Tunggakan mode ───────────────────────────────────
  const allArrears = React.useMemo(
    () => computeArrears(rows, selectedYear, kelasList),
    [rows, selectedYear, kelasList]
  )

  const filteredArrears = React.useMemo(() => {
    const minM = Number(arrearMinMonths)
    let result = minM > 0 ? allArrears.filter((e) => e.overdueMonthCount >= minM) : allArrears
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter((e) => e.nama.toLowerCase().includes(q) || e.nis.toLowerCase().includes(q))
    }
    return result
  }, [allArrears, arrearMinMonths, search])

  const paginatedRekap   = filteredRows.slice((page - 1) * limit, page * limit)
  const paginatedArrears = filteredArrears.slice((page - 1) * limit, page * limit)

  React.useEffect(() => { setPage(1) }, [
    search, selectedKelas, selectedYear, selectedKelompok,
    selectedPeriode, startMonth, endMonth, viewMode, arrearMinMonths,
  ])

  // Tagline config per mode — modern & professional
  const tagline = viewMode === "rekap"
    ? "Rekapitulasi Status Pembayaran SPP Bulanan"
    : "Pemantauan Piutang & Tunggakan SPP Siswa"

  const taglineColor = viewMode === "rekap" ? "text-primary" : "text-rose-500 dark:text-rose-400"

  return (
    <div className="bg-card text-card-foreground rounded-2xl border-0 shadow-sm overflow-hidden select-none transition-all duration-300">

      {/* ── Controls (single row at desktop) ─────────── */}
      <div className="p-4 w-full">
        <div className="flex flex-col lg:flex-row gap-3 items-center justify-between w-full">

          {/* Left: Tagline & Info Popover Button */}
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "-ml-4 h-9 shrink-0 select-none rounded-r-lg pl-4 pr-5 py-2 flex items-center border-none transition-colors duration-300 ease-in-out",
                viewMode === "rekap"
                  ? "bg-gradient-to-r from-primary/15 via-primary/6 to-transparent text-primary"
                  : "bg-gradient-to-r from-rose-500/20 via-rose-500/10 to-transparent text-rose-700 dark:text-rose-300"
              )}
            >
              <span className="text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-colors duration-300 ease-in-out">
                {tagline}
              </span>
            </div>

            {/* Info Button with Minimalist Legend Popover */}
            {viewMode === "rekap" && (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="w-6 h-6 rounded-full bg-primary/10 hover:bg-primary/20 dark:bg-primary/20 dark:hover:bg-primary/30 text-primary flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer shadow-xs border border-primary/20 shrink-0"
                    title="Informasi Indikator Status SPP"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-72 p-4 rounded-2xl bg-card border border-border/20 shadow-xl space-y-3" align="start">
                  <div className="flex items-center gap-2 border-b border-border/10 pb-2">
                    <Info className="w-4 h-4 text-primary shrink-0" />
                    <h4 className="text-xs font-black text-foreground uppercase tracking-wider">Keterangan Indikator Status</h4>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-start gap-2.5">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 border border-black/10 shrink-0 mt-0.5 shadow-xs" />
                      <div>
                        <span className="font-bold text-foreground block">Lunas</span>
                        <span className="text-[10px] text-muted-foreground">Pembayaran SPP bulan tersebut sudah tervalidasi.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-br from-rose-500 to-red-600 border border-black/10 shrink-0 mt-0.5 shadow-xs" />
                      <div>
                        <span className="font-bold text-rose-600 dark:text-rose-400 block">Menunggak / Belum Bayar</span>
                        <span className="text-[10px] text-muted-foreground">Sudah jatuh tempo hingga bulan berjalan belum dibayar.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 border border-black/10 shrink-0 mt-0.5 shadow-xs" />
                      <div>
                        <span className="font-bold text-amber-600 dark:text-amber-400 block">Cuti Studi</span>
                        <span className="text-[10px] text-muted-foreground">Bebas dari kewajiban SPP selama masa cuti.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-xs text-white">
                        <GraduationCap className="w-2.5 h-2.5 text-white" />
                      </div>
                      <div>
                        <span className="font-bold text-purple-600 dark:text-purple-400 block">Lulus</span>
                        <span className="text-[10px] text-muted-foreground">Telah menyelesaikan masa studi / lulus kelas.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-rose-600 to-red-700 text-white flex items-center justify-center shrink-0 mt-0.5 text-[7.5px] font-black shadow-xs">
                        K
                      </div>
                      <div>
                        <span className="font-bold text-rose-700 dark:text-rose-300 block">Keluar</span>
                        <span className="text-[10px] text-muted-foreground">Berhenti dari pembelajaran.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 border border-black/10 shrink-0 mt-0.5 shadow-xs" />
                      <div>
                        <span className="font-bold text-slate-600 dark:text-slate-400 block">Belum Bayar (Mendatang)</span>
                        <span className="text-[10px] text-muted-foreground">Bulan mendatang / belum jatuh tempo.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 pt-1.5 border-t border-border/10">
                      <UserRoundX className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-slate-500 block">Belum Terdaftar</span>
                        <span className="text-[10px] text-muted-foreground">Siswa belum terdaftar pada periode bulan tersebut.</span>
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>

          {/* Right: Search + Filters + Toggle */}
          <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 w-full lg:w-auto shrink-0 justify-end">

            <FilterSearchInput
              value={search}
              onValueChange={setSearch}
              placeholder="Cari siswa..."
              containerClassName="w-full sm:w-72"
            />

            <FilterAkademikDialog
              selectedKelas={selectedKelas}
              selectedKelompok={selectedKelompok}
              selectedPeriode={selectedPeriode}
              kelasList={kelasList}
              kelompokList={kelompokList}
              periodeList={periodeList}
              onApply={(kelas, kelompok, periode) => {
                setSelectedKelas(kelas)
                setSelectedKelompok(kelompok)
                setSelectedPeriode(periode)
              }}
            />

            {/* Context-sensitive 3rd filter */}
            {viewMode === "rekap" ? (
              <RentangWaktuDialog
                selectedYear={selectedYear}
                startMonth={startMonth}
                endMonth={endMonth}
                onApply={(year, startM, endM) => {
                  setSelectedYear(year)
                  setStartMonth(startM)
                  setEndMonth(endM)
                }}
                INDO_MONTHS_SHORT={INDO_MONTHS_SHORT}
                INDO_MONTHS_LONG={INDO_MONTHS_LONG}
              />
            ) : (
              <FilterSelect
                value={arrearMinMonths}
                onValueChange={setArrearMinMonths}
                placeholder="Semua Tunggakan"
                active={arrearMinMonths !== "0"}
                options={ARREAR_FILTER_OPTIONS}
                width="w-[160px]"
              />
            )}

            {/* Mode Toggle — always far right */}
            <SppModeToggle
              mode={viewMode}
              onChange={handleViewModeChange}
            />
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="px-4 pb-3">
        <div className="h-[1px] w-full bg-black/5 dark:bg-white/5" />
      </div>

      {/* ── Table content ────────────────────────────── */}
      <div className="relative w-full" data-testid="spp-status-table">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <LoadingSpinner label="Memuat status SPP..." size="md" />
          </div>
        ) : viewMode === "rekap" ? (
          /* Monitor mode — grid 12 bulan */
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse table-fixed">
                <thead>
                  <tr className="bg-[#eef1f6]/60 dark:bg-[#121620]/30 border-b border-black/10 dark:border-white/10 text-muted-foreground text-[10px] font-black uppercase tracking-wider select-none">
                    <th className="px-5 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground w-60 whitespace-nowrap">Siswa</th>
                    <th className="px-3 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground w-36 whitespace-nowrap">Kelas</th>
                    <th className="px-3 pr-8 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground w-44 whitespace-nowrap">Kelompok</th>
                    {displayedMonths.map(({ name }) => (
                      <th
                        key={name}
                        className="px-0.5 py-3.5 text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-9 whitespace-nowrap"
                      >
                        {name}
                      </th>
                    ))}
                    <th className="pl-6 pr-2 py-3.5 text-center text-[10px] font-black uppercase tracking-wider text-muted-foreground w-28 whitespace-nowrap">Status Bayar</th>
                    <th className="px-3 py-3.5 text-center text-[10px] font-black uppercase tracking-wider text-muted-foreground w-32 whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRekap.map((row) => (
                    <SppTableRow
                      key={row.nis}
                      mode="rekap"
                      row={row}
                      selectedYear={selectedYear}
                      displayedMonths={displayedMonths}
                      onClick={() => router.push(`/payments/siswa/${row.nis}`)}
                      onRemind={() => setReminderStudent(row)}
                    />
                  ))}
                  {paginatedRekap.length === 0 && (
                    <tr>
                      <td colSpan={displayedMonths.length + 5} className="px-6 py-16 text-center text-sm text-muted-foreground">
                        Tidak ada data siswa yang cocok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {filteredRows.length > 0 && (
              <Pagination page={page} total={filteredRows.length} limit={limit}
                onPageChange={setPage}
                onLimitChange={(n) => { setLimit(n); setPage(1) }}
              />
            )}
          </>
        ) : (
          /* Tunggakan mode — detail arrears table */
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse table-fixed">
                <thead>
                  <tr className="bg-rose-500/10 dark:bg-rose-900/20 border-b border-rose-500/15">
                    <th className="px-5 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-60 whitespace-nowrap">Siswa</th>
                    <th className="px-3 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-36 whitespace-nowrap">Kelas</th>
                    <th className="px-3 pr-8 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-44 whitespace-nowrap">Kelompok</th>
                    <th className="px-3 py-3.5 text-center text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-36 whitespace-nowrap">Tunggakan</th>
                    <th className="px-3 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-60 whitespace-nowrap">Detail Bulan</th>
                    <th className="px-3 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-40 whitespace-nowrap">Nominal</th>
                    <th className="px-3 py-3.5 text-center text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-32 whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedArrears.map((entry) => (
                    <SppTableRow
                      key={entry.nis}
                      mode="tunggakan"
                      entry={entry}
                      selectedYear={selectedYear}
                      onClick={() => router.push(`/payments/siswa/${entry.nis}`)}
                      onRemind={() => setReminderStudent(entry.row)}
                    />
                  ))}
                  {paginatedArrears.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center text-sm text-muted-foreground">
                        {allArrears.length === 0
                          ? "🎉 Tidak ada siswa yang menunggak SPP untuk tahun ini."
                          : "Tidak ada data yang cocok dengan filter saat ini."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {filteredArrears.length > 0 && (
              <Pagination page={page} total={filteredArrears.length} limit={limit}
                onPageChange={setPage}
                onLimitChange={(n) => { setLimit(n); setPage(1) }}
              />
            )}
          </>
        )}

        {/* WA Reminder — shared both modes */}
        <ReminderSppDialog
          student={reminderStudent}
          onClose={() => setReminderStudent(null)}
          selectedYear={selectedYear}
          kelasList={kelasList}
          waConfig={waConfig}
          INDO_MONTHS_SHORT={INDO_MONTHS_SHORT}
          INDO_MONTHS_LONG={INDO_MONTHS_LONG}
        />
      </div>
    </div>
  )
}
