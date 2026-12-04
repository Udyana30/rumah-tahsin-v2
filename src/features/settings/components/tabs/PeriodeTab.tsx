"use client"

import * as React from "react"
import { Calendar, Plus, Edit2, Loader2, CheckCircle2, Circle, ArrowUp, ArrowDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { SearchInput } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { SectionHeader } from "../SectionHeader"
import { usePeriodeSettings } from "../../hooks/usePeriodeSettings"
import { PeriodeModal } from "../modals/PeriodeModal"
import { IconAutoPeriode } from "@/components/icons"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Pagination } from "@/components/ui/pagination"
import { cn } from "@/lib/utils"

export function PeriodeTab() {
  const {
    periodes,
    loading,
    saving,
    searchQuery,
    setSearchQuery,
    modalOpen,
    setModalOpen,
    editPeriode,
    formData,
    setFormData,
    confirmOpen,
    setConfirmOpen,
    confirmConfig,
    handleOpenAdd,
    handleOpenEdit,
    handleSave,
    handleActivate,
    handleDelete,
    isAutoTrackEnabled,
    toggleAutoTrack,
  } = usePeriodeSettings()

  // Pagination & Sorting States
  const [sortOrder, setSortOrder] = React.useState<"desc" | "asc">("desc") // Default "desc": Upcoming/future dates first
  const [page, setPage] = React.useState(1)
  const [limit, setLimit] = React.useState(12) // Default 12 data per page

  // Reset page to 1 when search or sort order changes
  React.useEffect(() => {
    setPage(1)
  }, [searchQuery, sortOrder])

  const formatTanggalIndo = (dateStr?: string | Date | null) => {
    if (!dateStr) return "—"
    try {
      const date = new Date(dateStr)
      if (isNaN(date.getTime())) return String(dateStr)
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date)
    } catch {
      return String(dateStr)
    }
  }

  const formatBulanMulaiSpp = (p: any) => {
    const val = p.bulanMulaiSpp || p.tanggalKelasPerdana || p.tanggalMulai
    if (!val) return "—"
    try {
      const date = new Date(val)
      if (isNaN(date.getTime())) return "—"
      return new Intl.DateTimeFormat("id-ID", {
        month: "long",
        year: "numeric",
      }).format(date)
    } catch {
      return "—"
    }
  }

  // Filter and sort period list
  const filteredAndSortedPeriodes = React.useMemo(() => {
    const safePeriodes = Array.isArray(periodes) ? periodes : []
    let list = [...safePeriodes]

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter((p) => {
        if (!p || !p.nama) return false
        const nameMatch = p.nama.toLowerCase().includes(q)
        const startMatch = formatTanggalIndo(p.tanggalMulai).toLowerCase().includes(q)
        const endMatch = formatTanggalIndo(p.tanggalSelesai).toLowerCase().includes(q)
        const sppMatch = formatBulanMulaiSpp(p).toLowerCase().includes(q)
        return nameMatch || startMatch || endMatch || sppMatch
      })
    }

    // Sort logic based on Start Date (tanggalMulai / bulanMulaiSpp)
    return list.sort((a, b) => {
      const timeA = a.tanggalMulai ? new Date(a.tanggalMulai).getTime() : 0
      const timeB = b.tanggalMulai ? new Date(b.tanggalMulai).getTime() : 0

      // "desc": Upcoming/future dates first (larger timestamp first)
      // "asc": Past/older dates first (smaller timestamp first)
      return sortOrder === "desc" ? timeB - timeA : timeA - timeB
    })
  }, [periodes, searchQuery, sortOrder])

  // Paginated periodes for current page
  const paginatedPeriodes = React.useMemo(() => {
    const start = (page - 1) * limit
    return filteredAndSortedPeriodes.slice(start, start + limit)
  }, [filteredAndSortedPeriodes, page, limit])

  return (
    <div className="space-y-4">
      {/* Header + Control Panel in a single top row */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <SectionHeader
          icon={<Calendar className="w-4 h-4 text-primary" />}
          title="Periode Pendaftaran"
          desc="Kelola gelombang dan periode pendaftaran."
        />

        {/* Control toolbar on the right */}
        <div className="flex items-center gap-2 shrink-0 lg:mt-0.5 w-full lg:w-auto">
          {/* Search Input */}
          <SearchInput
            value={searchQuery}
            onValueChange={setSearchQuery}
            onClear={() => setSearchQuery("")}
            placeholder="Cari nama periode..."
            className="w-full sm:w-56"
          />

          {/* Tambah Periode Button */}
          <Button
            onClick={handleOpenAdd}
            size="sm"
            className="rounded-xl gap-1.5 text-xs font-bold h-9 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Periode
          </Button>

          {/* Auto Period Mode Button — Icon Only */}
          <Button
            type="button"
            size="icon"
            variant={isAutoTrackEnabled ? "default" : "outline"}
            onClick={toggleAutoTrack}
            className={cn(
              "h-9 w-9 rounded-xl transition-all shrink-0 cursor-pointer",
              isAutoTrackEnabled
                ? "bg-primary text-white border-primary shadow-xs hover:bg-primary/90"
                : "border-border/60 text-primary hover:bg-primary/10 hover:border-primary/30"
            )}
            title={
              isAutoTrackEnabled
                ? "Pelacak Otomatis AKTIF (Tersimpan di Browser & Database)"
                : "Pelacak Otomatis NONAKTIF (Klik untuk Mengaktifkan)"
            }
          >
            <IconAutoPeriode className={cn("w-4 h-4", isAutoTrackEnabled ? "text-white" : "text-primary")} />
          </Button>
        </div>
      </div>

      {/* Table Section */}
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <LoadingSpinner label="Memuat Periode..." size="sm" />
        </div>
      ) : filteredAndSortedPeriodes.length === 0 ? (
        <div className="text-center py-10 text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
          {searchQuery ? "Tidak ditemukan periode dengan kata kunci tersebut." : "Belum ada periode pendaftaran. Klik tombol di atas untuk membuat."}
        </div>
      ) : (
        <div className="border border-border rounded-2xl overflow-hidden shadow-xs bg-card flex flex-col">
          <div className="overflow-x-auto w-full">
            <Table className="w-full min-w-[640px]">
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-bold text-foreground text-xs h-10 px-4 select-none">
                    <button
                      type="button"
                      onClick={() => setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))}
                      className="inline-flex items-center gap-2 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 hover:text-foreground transition-colors cursor-pointer group select-none text-left"
                      title={sortOrder === "desc" ? "Urutkan Tanggal Terlama" : "Urutkan Tanggal Mendatang/Terbaru"}
                    >
                      <span className="p-1 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 group-hover:scale-110 transition-transform">
                        {sortOrder === "desc" ? (
                          <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </span>
                      <span>Nama Periode</span>
                    </button>
                  </TableHead>
                  <TableHead className="font-bold text-foreground text-xs h-10 px-4 whitespace-nowrap">Tanggal Mulai</TableHead>
                  <TableHead className="font-bold text-foreground text-xs h-10 px-4 whitespace-nowrap">Tanggal Selesai</TableHead>
                  <TableHead className="font-bold text-foreground text-xs h-10 px-4 whitespace-nowrap">Bulan Mulai SPP</TableHead>
                  <TableHead className="font-bold text-foreground text-xs h-10 px-4 text-right whitespace-nowrap">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedPeriodes.map((p) => (
                  <TableRow key={p.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-bold text-foreground text-xs py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {p.aktif && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                        <span className={cn(p.aktif && "text-primary")}>{p.nama}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs font-medium py-3 px-4 whitespace-nowrap">
                      {formatTanggalIndo(p.tanggalMulai)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs font-medium py-3 px-4 whitespace-nowrap">
                      {formatTanggalIndo(p.tanggalSelesai)}
                    </TableCell>
                    <TableCell className="py-3 px-4 whitespace-nowrap">
                      {p.aktif ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20">
                          {formatBulanMulaiSpp(p)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-background text-muted-foreground border border-border/70">
                          {formatBulanMulaiSpp(p)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        {/* Edit Button */}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg cursor-pointer"
                          onClick={() => handleOpenEdit(p)}
                          title="Edit Periode"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>

                        {/* Radio / Dot button for selecting global active variable */}
                        <Button
                          size="icon"
                          variant="ghost"
                          className={cn(
                            "h-8 w-8 rounded-lg transition-all cursor-pointer",
                            p.aktif
                              ? "text-primary hover:bg-primary/10 cursor-default"
                              : "text-muted-foreground/60 hover:text-primary hover:bg-primary/10"
                          )}
                          onClick={() => {
                            if (!p.aktif) handleActivate(p.id)
                          }}
                          title={p.aktif ? "Periode Aktif Global" : "Pilih sebagai Periode Aktif Global"}
                        >
                          {p.aktif ? (
                            <CheckCircle2 className="w-4 h-4 text-primary fill-primary/20" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Footer */}
          {filteredAndSortedPeriodes.length > 0 && (
            <Pagination
              page={page}
              total={filteredAndSortedPeriodes.length}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={(newLimit) => {
                setLimit(newLimit)
                setPage(1)
              }}
              limitOptions={[6, 12, 24, 48]}
            />
          )}
        </div>
      )}

      {/* Modal Dialog */}
      <PeriodeModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        editPeriode={editPeriode}
        formData={formData}
        setFormData={setFormData}
        onSave={handleSave}
        onDelete={handleDelete}
        saving={saving}
      />

      {/* Global Confirmation Alert Dialog */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        {...confirmConfig}
      />
    </div>
  )
}

