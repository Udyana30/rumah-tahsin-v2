"use client"

import * as React from "react"
import { Calendar, Plus, Edit2, Copy, Loader2, CheckCircle2, Circle } from "lucide-react"
import { Button } from "@/components/ui/button"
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

  const safePeriodes = Array.isArray(periodes) ? periodes : []

  return (
    <div className="space-y-4">
      {/* Header + Control Panel in a single top row, aligned horizontally with SectionHeader like BankAccountsTab */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <SectionHeader
          icon={<Calendar className="w-4 h-4 text-primary" />}
          title="Periode Pendaftaran"
          desc="Kelola gelombang dan periode pendaftaran."
        />

        {/* Control toolbar on the right, aligned horizontally with SectionHeader */}
        <div className="flex items-center gap-2 shrink-0 lg:mt-0.5 w-full lg:w-auto">
          {/* Search Input with peer focus color highlight */}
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
                ? "Pelacak Otomatis AKTIF (Tersimpan di Browser)"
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
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : safePeriodes.length === 0 ? (
        <div className="text-center py-10 text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
          {searchQuery ? "Tidak ditemukan periode dengan nama tersebut." : "Belum ada periode pendaftaran. Klik tombol di atas untuk membuat."}
        </div>
      ) : (
        <div className="border border-border rounded-2xl overflow-hidden shadow-xs bg-card">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-bold text-foreground text-xs h-9">Nama Periode</TableHead>
                <TableHead className="font-bold text-foreground text-xs h-9">Tanggal Mulai</TableHead>
                <TableHead className="font-bold text-foreground text-xs h-9">Tanggal Selesai</TableHead>
                <TableHead className="font-bold text-foreground text-xs h-9">Bulan Mulai SPP</TableHead>
                <TableHead className="font-bold text-foreground text-xs h-9 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {safePeriodes.map((p) => (
                <TableRow key={p.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-bold text-foreground text-xs py-2.5">
                    <div className="flex items-center gap-2">
                      {p.aktif && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                      <span className={cn(p.aktif && "text-primary")}>{p.nama}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs font-medium py-2.5">
                    {formatTanggalIndo(p.tanggalMulai)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs font-medium py-2.5">
                    {formatTanggalIndo(p.tanggalSelesai)}
                  </TableCell>
                  <TableCell className="py-2.5">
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
                  <TableCell className="text-right py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      {/* Edit Button */}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
                        onClick={() => handleOpenEdit(p)}
                        title="Edit Periode"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>

                      {/* Radio / Dot button for selecting global active variable (Paling Kanan) */}
                      <Button
                        size="icon"
                        variant="ghost"
                        className={cn(
                          "h-8 w-8 rounded-lg transition-all",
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
