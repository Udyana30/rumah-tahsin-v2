"use client"

import * as React from "react"
import { 
  Search, RefreshCw, BookOpen, Printer, ChevronLeft, ChevronRight, Filter,
  Calendar, ArrowUpDown, FileText, Eye, ChevronDown, ShieldCheck
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useRegistrants } from "../hooks/useRegistrants"
import { Input } from "@/components/ui/input"
import { FilterSearchInput } from "@/components/ui/filter-controls"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Registrant } from "../types"
import { RegistrantStatsCards } from "./RegistrantStatsCards"
import { RegistrantPrintDialog } from "./RegistrantPrintDialog"
import { RegistrantAvatar } from "./RegistrantAvatar"
import { Pagination } from "@/components/ui/pagination"

const statusBadgeColor = (status: string) => {
  switch (status) {
    case "Siswa_Aktif":
    case "Disetujui":
      return "bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-400"
    case "Menunggu_Verifikasi":
      return "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
    case "Menunggu_Pembayaran":
      return "bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-400"
    case "Revisi_Diperlukan":
      return "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400"
    case "Ditolak":
      return "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400"
    default:
      return "bg-slate-500/10 border-slate-500/30 text-slate-700 dark:text-slate-400"
  }
}

export function RegistrantListFeature() {
  const router = useRouter()
  const {
    registrants,
    classes,
    periodes,
    isLoading,
    mutate
  } = useRegistrants()

  const safePeriodes = React.useMemo(() => Array.isArray(periodes) ? periodes : [], [periodes])
  const safeClasses = React.useMemo(() => Array.isArray(classes) ? classes : [], [classes])
  const safeRegistrants = React.useMemo(() => Array.isArray(registrants) ? registrants : [], [registrants])

  // State Management
  const [search, setSearch] = React.useState("")
  const [selectedStatus, setSelectedStatus] = React.useState("semua")
  const [selectedClassId, setSelectedClassId] = React.useState("semua")
  const [selectedPeriodId, setSelectedPeriodId] = React.useState("semua")
  const [sortBy, setSortBy] = React.useState("newest") // newest, oldest, name-asc, name-desc

  // Pagination states
  const [page, setPage] = React.useState(1)
  const [limit, setLimit] = React.useState(30)

  // Print custom modal states
  const [showPrintModal, setShowPrintModal] = React.useState(false)

  // Reset page when filters change
  React.useEffect(() => {
    setPage(1)
  }, [search, selectedStatus, selectedClassId, selectedPeriodId, sortBy])

  // Name extractor
  const getName = (r: Registrant) => {
    const fd = r.formData || {}
    return fd.nama || fd.nama_lengkap || fd.name || Object.values(fd)[0] || "—"
  }

  // Status mapping to Label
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

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val)
  }

  // Process filters and sorting client-side
  const filteredAndSortedRegistrants = React.useMemo(() => {
    let result = [...safeRegistrants]

    // 1. Search filter
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter((r) => {
        const name = getName(r).toLowerCase()
        return name.includes(q) || r.id.toLowerCase().includes(q)
      })
    }

    // 2. Status filter
    if (selectedStatus !== "semua") {
      result = result.filter((r) => r.status === selectedStatus)
    }

    // 3. Class filter
    if (selectedClassId !== "semua") {
      result = result.filter((r) => r.kelas_id === selectedClassId)
    }

    // 4. Period filter
    if (selectedPeriodId !== "semua") {
      result = result.filter((r) => r.periode_id === selectedPeriodId)
    }

    // 5. Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case "newest": {
          const tA = a.created_at ? new Date(a.created_at).getTime() : 0
          const tB = b.created_at ? new Date(b.created_at).getTime() : 0
          return tB - tA
        }
        case "oldest": {
          const tA = a.created_at ? new Date(a.created_at).getTime() : 0
          const tB = b.created_at ? new Date(b.created_at).getTime() : 0
          return tA - tB
        }
        case "name-asc":
          return getName(a).localeCompare(getName(b), undefined, { numeric: true })
        case "name-desc":
          return getName(b).localeCompare(getName(a), undefined, { numeric: true })
        default:
          return 0
      }
    })

    return result
  }, [safeRegistrants, search, selectedStatus, selectedClassId, selectedPeriodId, sortBy])

  // Statistics calculated dynamically from the filtered subset
  const statsList = React.useMemo(() => {
    const total = filteredAndSortedRegistrants.length
    const pendingVerif = filteredAndSortedRegistrants.filter((r) => r.status === "Menunggu_Verifikasi").length
    const approved = filteredAndSortedRegistrants.filter((r) => r.status === "Disetujui" || r.status === "Siswa_Aktif").length
    const rejected = filteredAndSortedRegistrants.filter((r) => r.status === "Ditolak").length

    return [
      { label: "Total Pendaftar", value: total, color: "indigo" as const },
      { label: "Menunggu Verifikasi", value: pendingVerif, color: "amber" as const },
      { label: "Disetujui", value: approved, color: "green" as const },
      { label: "Ditolak", value: rejected, color: "red" as const }
    ]
  }, [filteredAndSortedRegistrants])

  // Paginated list slice
  const paginatedRegistrants = React.useMemo(() => {
    const startIndex = (page - 1) * limit
    return filteredAndSortedRegistrants.slice(startIndex, startIndex + limit)
  }, [filteredAndSortedRegistrants, page, limit])



  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header (No bottom border/divider) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="text-[22px] font-black leading-tight tracking-tight text-foreground">
            Pendaftaran
          </h1>
          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
            Kelola pengajuan pendaftaran dari calon siswa.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => { setPage(1); mutate(); }}
            disabled={isLoading}
            variant="outline"
            className="bg-card hover:bg-foreground/5 border border-border/15 text-foreground rounded-xl gap-2 font-bold text-xs h-9.5 px-3.5 shadow-sm flex items-center justify-center shrink-0 active:translate-y-[1px]"
            title="Segarkan Data"
          >
            <RefreshCw className={`w-4 h-4 text-muted-foreground ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            onClick={() => setShowPrintModal(true)}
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
        {/* Decorative background blurs */}
        <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

        {/* Dynamic Neumorphic Stats Cards */}
        <RegistrantStatsCards statsList={statsList} />

        {/* Unified Table and Search Area */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <LoadingSpinner label="Memuat Data Pendaftaran" size="md" />
          </div>
        ) : (
          <div className="bg-card text-card-foreground rounded-2xl border-0 shadow-sm overflow-hidden select-none transition-all duration-300">
            {/* Top filter control box */}
            <div className="p-4 w-full">
              <div className="flex flex-col xl:flex-row gap-3 items-center justify-between w-full">
                
                {/* Search Bar */}
                <FilterSearchInput
                  value={search}
                  onValueChange={setSearch}
                  placeholder="Cari nama atau ID..."
                  containerClassName="w-full xl:max-w-[420px]"
                />

                {/* Filters Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full xl:flex-1">
                  
                  {/* Status select filter */}
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
                      <div className="flex items-center gap-1.5 truncate">
                        <ShieldCheck className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <SelectValue />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border/15 text-xs">
                      <SelectItem value="semua">Semua Status</SelectItem>
                      <SelectItem value="Menunggu_Pembayaran">Menunggu Pembayaran</SelectItem>
                      <SelectItem value="Menunggu_Verifikasi">Menunggu Verifikasi</SelectItem>
                      <SelectItem value="Disetujui">Disetujui</SelectItem>
                      <SelectItem value="Ditolak">Ditolak</SelectItem>
                      <SelectItem value="Siswa_Aktif">Siswa Aktif</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Class select filter */}
                  <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                    <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
                      <div className="flex items-center gap-1.5 truncate">
                        <BookOpen className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <SelectValue />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border/15 text-xs">
                      <SelectItem value="semua">Semua Kelas</SelectItem>
                      {safeClasses.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.nama}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Period select filter */}
                  <Select value={selectedPeriodId} onValueChange={setSelectedPeriodId}>
                    <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
                      <div className="flex items-center gap-1.5 truncate">
                        <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <SelectValue />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border/15 text-xs">
                      <SelectItem value="semua">Semua Periode</SelectItem>
                      {safePeriodes.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.nama}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Sort Order filter */}
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
                      <div className="flex items-center gap-1.5 truncate">
                        <ArrowUpDown className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <SelectValue />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border/15 text-xs">
                      <SelectItem value="newest">Terbaru</SelectItem>
                      <SelectItem value="oldest">Terlama</SelectItem>
                      <SelectItem value="name-asc">Nama (A-Z)</SelectItem>
                      <SelectItem value="name-desc">Nama (Z-A)</SelectItem>
                    </SelectContent>
                  </Select>

                </div>
              </div>
            </div>

            {/* Clean Divider between search controls and table */}
            <div className="px-4 pb-3">
              <div className="h-[1px] w-full bg-black/5 dark:bg-white/5" />
            </div>

              {/* Table Container */}
              <div className="overflow-x-auto relative">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#eef1f6]/60 dark:bg-[#121620]/30 select-none">
                      {["ID Pendaftaran", "Nama Pendaftar", "Kelas", "Biaya", "Status", "Tanggal", "Aksi"].map((h) => (
                        <th
                          key={h}
                          className={`px-6 py-3.5 text-[10px] font-black text-muted-foreground uppercase tracking-wider ${
                            h === "Aksi" ? "text-right" : "text-left"
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRegistrants.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-24 text-xs font-black text-muted-foreground">
                          <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                          Tidak ada data pendaftaran yang cocok.
                        </td>
                      </tr>
                    ) : (
                      paginatedRegistrants.map((p) => (
                        <tr 
                          key={p.id} 
                          onClick={() => router.push(`/registrants/${p.id}`)}
                          className="border-t border-border/10 hover:bg-rose-500/5 transition-colors cursor-pointer select-none"
                        >
                          <td className="px-6 py-4 text-[10px] font-mono text-muted-foreground">{p.id}</td>
                          <td className="px-6 py-4 text-xs font-black text-foreground">
                            <div className="flex items-center gap-2.5">
                              <RegistrantAvatar nama={getName(p)} status={p.status} size="sm" />
                              <span className="truncate">{getName(p)}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="outline" className="text-[10px] py-0.5 px-2.5 bg-pink-500/10 border-pink-500/20 text-pink-700 dark:text-pink-400 font-bold flex items-center gap-1 w-fit">
                              <BookOpen className="w-3 h-3 text-pink-500" />
                              {p.kelas_nama}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-xs font-bold text-foreground">{formatRupiah(p.biaya)}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 text-[9px] font-bold py-0.5 px-2 rounded-full border ${statusBadgeColor(p.status)}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                p.status === "Siswa_Aktif" || p.status === "Disetujui" 
                                  ? "bg-green-500" 
                                  : p.status === "Menunggu_Verifikasi" 
                                  ? "bg-amber-500" 
                                  : p.status === "Menunggu_Pembayaran"
                                  ? "bg-blue-500"
                                  : p.status === "Revisi_Diperlukan"
                                  ? "bg-rose-500"
                                  : "bg-red-500"
                              }`} />
                              {getStatusLabel(p.status)}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-[10px] text-muted-foreground">{new Date(p.created_at).toLocaleDateString("id-ID")}</td>
                          <td className="px-6 py-4 text-right">
                            <Button
                              onClick={(e) => { e.stopPropagation(); router.push(`/registrants/${p.id}`); }}
                              size="sm"
                              variant="outline"
                              className="rounded-xl border-border/15 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 bg-card h-8 px-3 gap-1.5 text-xs font-bold"
                            >
                              <Eye className="w-3.5 h-3.5" /> Detail
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination controls inside the unified card */}
              {filteredAndSortedRegistrants.length > 0 && (
                <Pagination
                  page={page}
                  total={filteredAndSortedRegistrants.length}
                  limit={limit}
                  onPageChange={setPage}
                  onLimitChange={(newLimit) => {
                    setLimit(newLimit)
                    setPage(1)
                  }}
                />
              )}
          </div>
        )}
      </div>

      {/* PRINT SETUP MODAL POPUP */}
      <RegistrantPrintDialog 
        open={showPrintModal}
        onOpenChange={setShowPrintModal}
        registrants={safeRegistrants}
        classes={safeClasses}
        periodes={safePeriodes}
        mutate={mutate}
      />
    </div>
  )
}
