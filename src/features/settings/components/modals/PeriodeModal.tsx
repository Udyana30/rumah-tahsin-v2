"use client"

import * as React from "react"
import { Calendar, Loader2, Save, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { DatePicker } from "@/components/ui/date-picker"
import { Periode, PeriodeFormData } from "../../types/periode"

interface PeriodeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editPeriode: Periode | null
  formData: PeriodeFormData
  setFormData: React.Dispatch<React.SetStateAction<PeriodeFormData>>
  onSave: () => Promise<void>
  onDelete?: (periode: Periode) => void
  saving: boolean
}

export function PeriodeModal({
  open,
  onOpenChange,
  editPeriode,
  formData,
  setFormData,
  onSave,
  onDelete,
  saving,
}: PeriodeModalProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave()
  }

  const handleDelete = () => {
    if (editPeriode && onDelete) {
      onDelete(editPeriode)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border border-border bg-card shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <DialogHeader className="px-6 pt-3.5 pb-3 border-b border-border bg-card shrink-0">
          <DialogTitle className="text-base font-black tracking-tight text-foreground flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            {editPeriode ? "Edit Periode Pendaftaran" : "Tambah Periode Pendaftaran"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pengaturan detail periode pendaftaran.
          </DialogDescription>
        </DialogHeader>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto px-6 pb-6 space-y-4">
          {/* Nama Periode */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Nama Periode <span className="text-destructive">*</span>
            </Label>
            <Input
              value={formData.nama}
              onChange={(e) => setFormData((prev) => ({ ...prev, nama: e.target.value }))}
              placeholder="Contoh: Gelombang I - 2026/2027"
              className="rounded-xl text-sm h-10"
              autoFocus
            />
          </div>

          {/* Date Range Row 1: Registration Start & End */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Tanggal Mulai Daftar
              </Label>
              <DatePicker
                value={formData.tanggalMulai}
                onChange={(val) => setFormData((prev) => ({ ...prev, tanggalMulai: val }))}
                placeholder="Pilih tanggal"
                toDate={formData.tanggalSelesai ? new Date(formData.tanggalSelesai) : undefined}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Tanggal Selesai Daftar
              </Label>
              <DatePicker
                value={formData.tanggalSelesai}
                onChange={(val) => setFormData((prev) => ({ ...prev, tanggalSelesai: val }))}
                placeholder="Pilih tanggal"
                fromDate={formData.tanggalMulai ? new Date(formData.tanggalMulai) : undefined}
              />
            </div>
          </div>

          {/* Date Range Row 2: Temu Perdana & Kelas Perdana */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Temu Perdana
              </Label>
              <DatePicker
                value={formData.tanggalTemuPerdana}
                onChange={(val) => setFormData((prev) => ({ ...prev, tanggalTemuPerdana: val }))}
                placeholder="Pilih tanggal"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Kelas Perdana
              </Label>
              <DatePicker
                value={formData.tanggalKelasPerdana}
                onChange={(val) => {
                  setFormData((prev) => {
                    // Auto-fill bulanMulaiSpp based on Kelas Perdana month/year if not custom-overridden
                    let autoMonth = prev.bulanMulaiSpp
                    if (val) {
                      const d = new Date(val)
                      if (!isNaN(d.getTime())) {
                        const yyyy = d.getFullYear()
                        const mm = String(d.getMonth() + 1).padStart(2, "0")
                        autoMonth = `${yyyy}-${mm}-01`
                      }
                    }
                    return {
                      ...prev,
                      tanggalKelasPerdana: val,
                      bulanMulaiSpp: autoMonth,
                    }
                  })
                }}
                placeholder="Pilih tanggal"
              />
            </div>
          </div>

          {/* Bulan Mulai SPP Row */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Bulan Mulai SPP <span className="text-[10px] text-primary lowercase font-normal">(Acuan awal dot SPP)</span>
              </Label>
            </div>
            <DatePicker
              value={formData.bulanMulaiSpp}
              onChange={(val) => setFormData((prev) => ({ ...prev, bulanMulaiSpp: val }))}
              placeholder="Otomatis dari kelas perdana / pilih kustom"
            />
          </div>

          {/* Aktif Toggle */}
          <div className="flex items-center justify-between p-3.5 mb-7 bg-muted/40 border border-border/60 rounded-xl mt-1">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-foreground">Jadikan Periode Aktif Global</div>
              <div className="text-[10px] text-muted-foreground">
                Otomatis menonaktifkan periode aktif lainnya.
              </div>
            </div>
            <Switch
              checked={formData.aktif}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, aktif: checked }))}
            />
          </div>

          {/* Footer */}
          <DialogFooter className="pt-4 border-t border-border flex items-center justify-between sm:justify-between sm:space-x-0 w-full shrink-0">
            {editPeriode && onDelete ? (
              <Button
                type="button"
                variant="destructiveLow"
                size="sm"
                onClick={handleDelete}
                disabled={saving}
                className="rounded-xl font-bold gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Periode
              </Button>
            ) : (
              <div />
            )}

            <Button type="submit" disabled={saving} className="rounded-xl text-xs gap-1.5 font-bold">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {editPeriode ? "Simpan Perubahan" : "Tambah Periode"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
