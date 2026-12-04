"use client"

import * as React from "react"
import {
  FileImage, Check, X, Loader2, ZoomIn, ZoomOut, Search, Info, ChevronRight, Clock, BookOpen, Layers, ArrowUp, ArrowDown
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LoadingSpinner } from "@/components/loading-spinner"
import { usePayments } from "../hooks/usePayments"
import { useClassList } from "@/features/class/hooks/useClassList"
import { useGroups } from "@/features/group/hooks/useGroups"
import { resolveImageUrl } from "@/lib/image-utils"
import { formatRupiah } from "@/utils/currency-utils"
import { formatDateTimeIndo } from "@/utils/date-utils"
import { Payment } from "../types"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { FilterSearchInput, FilterSelect } from "@/components/ui/filter-controls"
import { SelectItem } from "@/components/ui/select"
import { IconKelasInduk } from "@/components/icons"
import { StudentAvatar } from "@/components/student-avatar"
import { Pagination } from "@/components/ui/pagination"
import { usePersistedFilters } from "@/hooks/usePersistedFilters"

function CorruptImagePlaceholder() {
  return (
    <div className="w-[280px] sm:w-[310px] rounded-2xl bg-card/70 backdrop-blur-md border border-border/15 p-6 shadow-xl flex flex-col items-center justify-center text-center space-y-3.5 select-none shrink-0">
      <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/20 flex items-center justify-center text-amber-500 shadow-inner">
        <FileImage className="w-6 h-6 shrink-0" />
      </div>
      <div className="space-y-1">
        <div className="text-xs font-black text-foreground">
          Gambar Bukti Corrupt / Rusak
        </div>
        <p className="text-[10px] text-muted-foreground font-medium leading-relaxed">
          Berkas gambar bukti transfer tidak dapat dimuat atau berkas Cloudinary rusak.
        </p>
      </div>
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[9px] font-bold uppercase tracking-wider">
        <Info className="w-3 h-3 shrink-0" />
        Bukti Tidak Tersedia
      </div>
    </div>
  )
}

// =============================================================================
// PembayaranTerbaruTab — list and verify pending SPP payments in table format
// =============================================================================

export function PembayaranTerbaruTab() {
  const { classes } = useClassList()
  const { groups } = useGroups()

  const [verifTarget, setVerifTarget] = React.useState<Payment | null>(null)
  const [zoom, setZoom] = React.useState(1)
  const [imageError, setImageError] = React.useState(false)
  const [processing, setProcessing] = React.useState(false)

  // Filter & Sort States (F-02 Persisted SSOT)
  const { filters, setFilter } = usePersistedFilters({
    routeKey: "/payments",
    defaults: {
      rec_q: "",
      rec_kelas: "all",
      rec_kelompok: "all",
      rec_sort: "desc",
      rec_page: 1,
      rec_limit: 30,
    },
    pageKey: "rec_page",
  })

  const [draftSearch, setDraftSearch] = React.useState<string | null>(null)
  const submittedSearch = filters.rec_q
  const searchQuery = draftSearch ?? submittedSearch

  const setSearchQuery = React.useCallback(
    (val: string) => {
      if (val === "" && submittedSearch !== "") {
        setDraftSearch(null)
        setFilter("rec_q", "")
      } else {
        setDraftSearch(val)
      }
    },
    [submittedSearch, setFilter]
  )

  const selectedClass = filters.rec_kelas
  const selectedGroup = filters.rec_kelompok
  const sortOrder: "desc" | "asc" = filters.rec_sort === "asc" ? "asc" : "desc"
  const page = filters.rec_page
  const limit = filters.rec_limit

  const setSelectedClass = React.useCallback((v: string) => setFilter("rec_kelas", v), [setFilter])
  const setSelectedGroup = React.useCallback((v: string) => setFilter("rec_kelompok", v), [setFilter])
  const setSortOrder = React.useCallback(
    (v: React.SetStateAction<"desc" | "asc">) => {
      const next = typeof v === "function" ? v(sortOrder) : v
      setFilter("rec_sort", next)
    },
    [setFilter, sortOrder]
  )
  const setPage = React.useCallback((v: number) => setFilter("rec_page", v), [setFilter])
  const setLimit = React.useCallback((v: number) => setFilter("rec_limit", v), [setFilter])

  const handleSearchSubmit = (val: string) => {
    setDraftSearch(null)
    setFilter("rec_q", val)
  }

  const { payments, total, isLoading, mutate, validatePayment, rejectPayment } = usePayments({
    page,
    limit,
    status: "Menunggu",
    q: submittedSearch,
    kelas: selectedClass,
    kelompok: selectedGroup,
    sortOrder
  })

  // Rejection Dialog states
  const [isRejectDialogOpen, setIsRejectDialogOpen] = React.useState(false)
  const [alasanPenolakan, setAlasanPenolakan] = React.useState("")

  // Reset dialog states
  React.useEffect(() => {
    if (verifTarget) {
      setImageError(false)
      setZoom(1)
    }
  }, [verifTarget])

  const handleValidate = async () => {
    if (!verifTarget) return
    setProcessing(true)
    try {
      await validatePayment(verifTarget.id, "")
      toast.success("Pembayaran berhasil divalidasi.")
      setVerifTarget(null)
      mutate()
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Gagal memproses pembayaran.")
    } finally {
      setProcessing(false)
    }
  }

  const handleRejectConfirm = async () => {
    if (!verifTarget) return
    if (!alasanPenolakan.trim()) {
      toast.error("Alasan penolakan wajib diisi.")
      return
    }
    setProcessing(true)
    try {
      await rejectPayment(verifTarget.id, alasanPenolakan)
      toast.success("Pembayaran berhasil ditolak.")
      setIsRejectDialogOpen(false)
      setVerifTarget(null)
      mutate()
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Gagal memproses penolakan.")
    } finally {
      setProcessing(false)
    }
  }

  const buktiUrl = verifTarget?.buktiPath ? resolveImageUrl(verifTarget.buktiPath) : null

  return (
    <div className="bg-card text-card-foreground rounded-2xl border-0 shadow-sm overflow-hidden select-none transition-all duration-300">
      {/* Controls */}
      <div className="p-4 w-full">
        <div className="flex flex-col lg:flex-row gap-3 items-center justify-between w-full">
          {/* Left: Subtle Gradient Tagline in Yellow/Amber */}
          <div className="-ml-4 pl-4 pr-12 py-2 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent flex items-center select-none w-fit rounded-r-lg shrink-0 h-9.5">
            <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
              LOG VERIFIKASI PEMBAYARAN PENDING
            </span>
          </div>

          {/* Right: Search & Select Filters */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Search Input */}
            <FilterSearchInput
              placeholder="Cari Pembayaran... (Tekan Enter)"
              value={searchQuery}
              onValueChange={setSearchQuery}
              onSearch={handleSearchSubmit}
              containerClassName="flex-1 sm:w-64 min-w-[200px]"
            />

            {/* Filter Kelas Select */}
            <FilterSelect
              value={selectedClass}
              onValueChange={setSelectedClass}
              placeholder="Semua Kelas"
              icon={<IconKelasInduk className="w-3.5 h-3.5 text-primary shrink-0" />}
              width="w-[135px]"
            >
              <SelectItem value="all" className="text-xs">Semua Kelas</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id} className="text-xs">
                  {c.nama}
                </SelectItem>
              ))}
            </FilterSelect>

            {/* Filter Kelompok Select */}
            <FilterSelect
              value={selectedGroup}
              onValueChange={setSelectedGroup}
              placeholder="Semua Kelompok"
              icon={<Layers className="w-3.5 h-3.5 text-primary shrink-0" />}
              width="w-[145px]"
            >
              <SelectItem value="all" className="text-xs">Semua Kelompok</SelectItem>
              {groups.map((g) => (
                <SelectItem key={g.id} value={g.id} className="text-xs">
                  {g.nama}
                </SelectItem>
              ))}
            </FilterSelect>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="px-4 pb-3">
        <div className="h-[1px] w-full bg-black/5 dark:bg-white/5" />
      </div>

      {/* Table Section */}
      <div className="relative w-full text-foreground" data-testid="pembayaran-terbaru-tab">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <LoadingSpinner label="Memuat data pembayaran..." size="md" />
          </div>
        ) : payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-3">
              <Info className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-foreground">Tidak Ada Pembayaran Menunggu</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Semua pengajuan pembayaran SPP telah diverifikasi atau tidak cocok dengan filter yang dipilih.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr className="bg-[#eef1f6]/60 dark:bg-[#121620]/30 border-b border-black/10 dark:border-white/10 text-muted-foreground text-[10px] font-black uppercase tracking-wider select-none">
                  <th className="px-5 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))}
                      className="inline-flex items-center gap-2 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 hover:text-foreground transition-colors cursor-pointer group select-none text-left"
                      title={sortOrder === "desc" ? "Urutkan Terlama" : "Urutkan Terbaru"}
                    >
                      <span className="p-1 rounded-md bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/20 group-hover:scale-110 transition-transform">
                        {sortOrder === "desc" ? (
                          <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </span>
                      <span>ID Transaksi</span>
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground whitespace-nowrap">Tanggal</th>
                  <th className="px-5 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground whitespace-nowrap">Siswa</th>
                  <th className="px-4 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground w-32 whitespace-nowrap">Kelas</th>
                  <th className="px-4 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground w-32 whitespace-nowrap">Kelompok</th>
                  <th className="px-4 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-muted-foreground w-32 whitespace-nowrap">Total Nominal</th>
                  <th className="px-5 py-3.5 text-right text-[10px] font-black uppercase tracking-wider text-muted-foreground whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => {
                  const studentClass = p.siswa?.siswaKelas?.[0]?.kelas?.nama || "—"
                  const studentGroup = p.siswa?.siswaKelompok?.[0]?.kelompok?.nama || "—"
                  const name = p.siswa?.nama || p.pengirim || "Siswa"
                  const initials = name
                    .split(" ")
                    .filter(Boolean)
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()

                  return (
                    <tr
                      key={p.id}
                      className="border-b border-black/5 dark:border-white/5 hover:bg-foreground/2 transition-colors cursor-pointer"
                      onClick={() => setVerifTarget(p)}
                    >
                      {/* ID Transaksi */}
                      <td className="px-5 py-3.5 font-mono text-[10px] text-muted-foreground">{p.id}</td>
                      
                      {/* Tanggal & Jam */}
                      <td className="px-4 py-3.5 text-xs text-foreground font-medium">{formatDateTimeIndo(p.tanggal)}</td>
                      
                      {/* Siswa */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-400 via-rose-300 to-pink-400 dark:from-rose-800 dark:via-rose-900 dark:to-slate-900 flex items-center justify-center border-t border-l border-white/40 border-r border-b border-black/15 shadow-[2px_2px_5px_rgba(225,29,72,0.25),_-2px_-2px_5px_rgba(255,255,255,0.9),_inset_0_2px_3px_rgba(255,255,255,0.4)] dark:shadow-[2px_2px_5px_rgba(0,0,0,0.4),_-2px_-2px_5px_rgba(255,255,255,0.05),_inset_0_2px_3px_rgba(255,255,255,0.15)] text-white font-black text-xs shrink-0 select-none tracking-wider">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-black text-foreground truncate max-w-[200px]" title={name}>
                              {name}
                            </div>
                            <div className="font-mono text-[10px] text-muted-foreground mt-0.5 select-all">
                              {p.siswa?.nis || p.nis || "—"}
                            </div>
                          </div>
                        </div>
                      </td>
                      
                      {/* Kelas */}
                      <td className="px-4 py-3.5 w-32 whitespace-nowrap">
                        {studentClass && studentClass !== "—" ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-primary bg-primary/5 dark:bg-primary/10 border border-primary/10 px-2 py-0.5 rounded-md select-none max-w-[150px] truncate">
                            <IconKelasInduk className="w-3 h-3 shrink-0" />
                            <span className="truncate">{studentClass}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">—</span>
                        )}
                      </td>
                      
                      {/* Kelompok (Polos, Tidak Berwarna) */}
                      <td className="px-4 py-3.5 w-32 whitespace-nowrap">
                        {studentGroup && studentGroup !== "—" ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-foreground/75 bg-muted/60 dark:bg-white/5 border border-border/30 px-2 py-0.5 rounded-md select-none max-w-[150px] truncate">
                            <Layers className="w-3 h-3 shrink-0" />
                            <span className="truncate">{studentGroup}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">—</span>
                        )}
                      </td>
                      
                      {/* Total Nominal */}
                      <td className="px-4 py-3.5 text-xs font-black text-primary">{formatRupiah(p.total)}</td>
                      
                      {/* Aksi */}
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setVerifTarget(p)
                          }}
                          data-testid={`btn-verifikasi-${p.id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 px-3 py-1.5 rounded-xl transition-all active:translate-y-[1px] cursor-pointer"
                        >
                          Verifikasi
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Control */}
        {total > 0 && (
          <Pagination
            page={page}
            total={total}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={(newLimit) => {
              setLimit(newLimit)
              setPage(1)
            }}
          />
        )}
      </div>

      {/* Dual-Pane Verification Dialog */}
      <Dialog open={!!verifTarget} onOpenChange={(open) => !open && setVerifTarget(null)}>
        {verifTarget && (
          <DialogContent
            size="5xl"
            className="w-[90vw] max-w-5xl max-h-[82vh] h-[76vh] min-h-[490px] p-0 overflow-hidden rounded-2xl border border-border/15 shadow-2xl"
            data-testid="verification-dialog"
          >
            <div className="w-full h-full flex flex-col md:flex-row min-h-0">
              {/* Left Panel: Metadata Details */}
              <div className="w-full md:w-1/2 flex flex-col h-full border-r border-border/10 bg-card">
                {/* Header */}
                <DialogTitle className="px-6 pt-5 pb-4 border-b border-border/10 shrink-0">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20">
                        Verifikasi Pembayaran SPP
                      </span>
                      <h2 className="text-lg font-black text-foreground mt-2">
                        Detail Transaksi
                      </h2>
                      <p className="text-[10px] text-muted-foreground font-mono mt-1">
                        ID: {verifTarget.id}
                      </p>
                    </div>
                  </div>
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Periksa rincian setoran dan bukti transfer sebelum memvalidasi pembayaran.
                </DialogDescription>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 min-h-0">
                  {/* Student Profile Card */}
                  <div className="rounded-xl border border-border/15 bg-foreground/[0.02] p-4 flex items-center gap-3">
                    <StudentAvatar nama={verifTarget.siswa?.nama || verifTarget.pengirim || "Siswa"} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-foreground truncate">
                        {verifTarget.siswa?.nama || verifTarget.pengirim}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                        NIS: {verifTarget.siswa?.nis || verifTarget.nis || "—"}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="text-[9px] px-2 py-0.5 rounded bg-pink-500/10 text-pink-600 dark:text-pink-400 border border-pink-500/20 font-bold select-none">
                          {verifTarget.siswa?.siswaKelas?.[0]?.kelas?.nama || "—"}
                        </span>
                        <span className="text-[9px] px-2 py-0.5 rounded border border-border/30 text-foreground/75 font-bold select-none bg-muted/60 dark:bg-white/5">
                          {verifTarget.siswa?.siswaKelompok?.[0]?.kelompok?.nama || "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sender & Date Meta Grid (matching RiwayatAuditTab) */}
                  <div className="rounded-xl border border-border/10 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-left">
                      <div className="min-w-0">
                        <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-0.5">
                          ID Transaksi
                        </div>
                        <div className="text-foreground font-mono text-[11px] font-bold truncate">
                          {verifTarget.id}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-0.5">
                          Waktu Setor
                        </div>
                        <div className="text-foreground font-mono font-bold text-[11px]">
                          {formatDateTimeIndo(verifTarget.tanggal)}
                        </div>
                      </div>
                      <div className="min-w-0 sm:col-span-2 border-t border-border/10 pt-2.5">
                        <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-0.5">
                          Nama Pengirim
                        </div>
                        <div className="text-foreground font-black">{verifTarget.pengirim || "—"}</div>
                      </div>
                    </div>
                  </div>

                  {/* Bill Details Table */}
                  <div className="space-y-2.5">
                    <h4 className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                      Rincian Setoran SPP
                    </h4>
                    <div className="rounded-xl border border-border/15 overflow-hidden text-xs">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-foreground/[0.02] border-b border-border/10 text-muted-foreground font-bold text-[9px] uppercase">
                            <th className="text-left px-4 py-2.5 font-bold">Item Pembayaran</th>
                            <th className="text-right px-4 py-2.5 font-bold">Nominal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/10">
                          {verifTarget.detailPembayaran && verifTarget.detailPembayaran.length > 0 ? (
                            verifTarget.detailPembayaran.map((d) => (
                              <tr key={d.id} className="text-foreground">
                                <td className="px-4 py-2.5 font-medium">{d.item || `SPP ${d.bulan}`}</td>
                                <td className="px-4 py-2.5 text-right font-bold text-foreground">{formatRupiah(d.nominal)}</td>
                              </tr>
                            ))
                          ) : (
                            <tr className="text-foreground">
                              <td className="px-4 py-2.5 font-medium">{verifTarget.keterangan || "SPP"}</td>
                              <td className="px-4 py-2.5 text-right font-bold text-foreground">{formatRupiah(verifTarget.total)}</td>
                            </tr>
                          )}
                          <tr className="bg-primary/5 font-black text-primary border-t border-primary/20">
                            <td className="px-4 py-2.5 text-xs">Total Setor</td>
                            <td className="px-4 py-2.5 text-right text-sm">{formatRupiah(verifTarget.total)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Sticky Action Footer */}
                <div className="px-6 py-4 border-t border-border/10 bg-card shrink-0 flex flex-col gap-2">
                  <Button
                    onClick={handleValidate}
                    disabled={processing}
                    data-testid="btn-validasi-pembayaran"
                    className="w-full bg-green-600 hover:bg-green-700 text-white rounded-xl font-black text-xs h-10 gap-2 active:translate-y-[1px] cursor-pointer shadow-sm"
                  >
                    {processing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        Validasi Pembayaran
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={() => {
                      setAlasanPenolakan("")
                      setIsRejectDialogOpen(true)
                    }}
                    disabled={processing}
                    data-testid="btn-tolak-pembayaran"
                    variant="outline"
                    className="w-full h-9 border-destructive/20 text-destructive hover:bg-destructive/5 rounded-xl font-bold text-xs gap-2 active:translate-y-[1px] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Tolak Pembayaran
                  </Button>
                </div>
              </div>

              {/* Right Panel: Image Proof Viewer */}
              <div className="w-full md:w-1/2 bg-slate-900/5 dark:bg-black/20 flex flex-col h-full relative overflow-hidden">
                {/* Floating Glassmorphic Header */}
                <div className="absolute top-4 left-4 z-10 text-[10px] font-black uppercase tracking-wider text-muted-foreground bg-card/85 backdrop-blur-md rounded-lg px-3 py-1.5 border border-border/15 shadow-sm select-none">
                  Bukti Transfer
                </div>

                {/* Floating Glassmorphic Zoom Controls */}
                {buktiUrl && !imageError && (
                  <div className="absolute bottom-4 right-4 flex gap-1.5 z-10 select-none">
                    <button
                      onClick={() => setZoom((z) => Math.min(z + 0.2, 3))}
                      data-testid="btn-zoom-in"
                      className="w-9 h-9 rounded-xl bg-card/85 backdrop-blur-md shadow-sm border border-border/15 flex items-center justify-center hover:bg-card cursor-pointer active:translate-y-[1px]"
                      title="Perbesar"
                    >
                      <ZoomIn className="w-4 h-4 text-foreground" />
                    </button>
                    <button
                      onClick={() => setZoom((z) => Math.max(z - 0.2, 0.5))}
                      data-testid="btn-zoom-out"
                      className="w-9 h-9 rounded-xl bg-card/85 backdrop-blur-md shadow-sm border border-border/15 flex items-center justify-center hover:bg-card cursor-pointer active:translate-y-[1px]"
                      title="Perkecil"
                    >
                      <ZoomOut className="w-3.5 h-3.5 text-foreground" />
                    </button>
                  </div>
                )}

                {/* Scrollable Image Content */}
                <div className="flex-1 overflow-auto flex items-center justify-center p-8 min-h-0">
                  <div
                    className="transition-transform duration-300 ease-out flex items-center justify-center"
                    style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
                  >
                    {buktiUrl && !imageError ? (
                      <img
                        src={buktiUrl}
                        alt="Bukti Transfer"
                        onError={() => setImageError(true)}
                        className="max-w-[320px] max-h-[50vh] md:max-h-[58vh] rounded-xl shadow-xl border border-border/15 object-contain"
                      />
                    ) : (
                      <CorruptImagePlaceholder />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Alasan Penolakan Dialog (Component Global Dialog Sistem Terbaru) */}
      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent size="md" className="rounded-2xl border border-border/15 p-6 bg-card shadow-2xl">
          <DialogTitle className="text-base font-black text-foreground">
            Konfirmasi Penolakan Pembayaran
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Silakan masukkan alasan penolakan pembayaran ini. Alasan ini wajib diisi dan akan tercatat pada jurnal audit keuangan.
          </DialogDescription>
          
          <div className="space-y-4 my-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Alasan Penolakan <span className="text-destructive font-normal">(wajib diisi)</span>
              </label>
              <textarea
                value={alasanPenolakan}
                onChange={(e) => setAlasanPenolakan(e.target.value)}
                placeholder="Masukkan alasan penolakan (misal: Bukti transfer tidak terbaca, nominal tidak sesuai)..."
                className="w-full text-xs p-3 border border-border/15 bg-background hover:bg-foreground/[0.01] rounded-xl focus:outline-none focus:ring-1 focus:ring-primary min-h-[90px] resize-none text-foreground"
              />
            </div>
          </div>
          
          <div className="flex items-center justify-end gap-2.5">
            <Button
              variant="outline"
              onClick={() => setIsRejectDialogOpen(false)}
              className="rounded-xl text-xs font-bold px-4 h-9.5 cursor-pointer"
            >
              Batal
            </Button>
            <Button
              onClick={handleRejectConfirm}
              disabled={processing}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-xl font-black text-xs px-4 h-9.5 gap-1.5 cursor-pointer"
            >
              {processing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <>
                  <X className="w-3.5 h-3.5" />
                  Tolak Pembayaran
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ReceiptMockup({ target }: { target: Payment }) {
  return (
    <div className="w-[320px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-border/15 p-6 font-mono text-xs text-foreground space-y-4 select-none">
      <div className="text-center pb-4 border-b border-dashed border-border/20">
        <div className="font-black text-foreground text-sm tracking-tight">BANK SYARIAH NUSANTARA</div>
        <div className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider font-bold">Bukti Transfer (Simulasi)</div>
      </div>
      <div className="space-y-2 py-2">
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">No. Referensi</span>
          <span className="text-foreground font-bold text-right truncate">BSN-{target.id.split("-").pop() || target.id}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Tanggal</span>
          <span className="text-foreground font-bold text-right truncate">{formatDateTimeIndo(target.tanggal)}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Pengirim</span>
          <span className="text-foreground font-bold text-right truncate">{target.pengirim || "—"}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Penerima</span>
          <span className="text-foreground font-bold text-right truncate">Rumah Tahsin Al Fatih</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Keterangan</span>
          <span className="text-foreground font-bold text-right truncate">{target.keterangan || "SPP"}</span>
        </div>
      </div>
      <div className="border-t border-dashed border-border/20 pt-4">
        <div className="text-[9px] text-muted-foreground uppercase tracking-wider font-bold">Jumlah Transfer</div>
        <div className="text-2xl font-black text-primary mt-1">{formatRupiah(target.total)}</div>
      </div>
      <div className="pt-3 border-t border-dashed border-border/20 text-center">
        <div className="inline-flex items-center gap-1.5 text-[10px] text-amber-500 font-bold uppercase tracking-wider font-sans">
          <Info className="w-3.5 h-3.5" />
          Bukti transfer belum diunggah
        </div>
      </div>
    </div>
  )
}
